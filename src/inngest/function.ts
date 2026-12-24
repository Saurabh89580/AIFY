import { NonRetriableError } from "inngest";
import { planExecution } from "@/features/executions/engine/graph";
import { runPlan } from "@/features/executions/engine/run-plan";
import { TemplateError } from "@/features/executions/engine/template";
import { executorRegistry } from "@/features/executions/lib/executor-registry";
import type { NodeResult } from "@/features/executions/types";
import { ExecutionStatus, NodeRunStatus, NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { workflowChannel } from "./channel";
import { inngest } from "./client";
import type { WorkflowEventData } from "./send";

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-workflow",
    retries: process.env.NODE_ENV === "production" ? 3 : 0,
    onFailure: async ({ event }) => {
      // updateMany: the execution may not exist if the first step failed.
      await prisma.execution.updateMany({
        where: { inngestEventId: event.data.event.id },
        data: {
          status: ExecutionStatus.FAILED,
          finishedAt: new Date(),
          error: event.data.error.message || "Unknown error",
          errorStack: event.data.error.stack,
        },
      });
    },
  },
  { event: "workflows/execute.workflow" },
  async ({ event, step, publish }) => {
    const {
      workflowId,
      triggerType = NodeType.MANUAL_TRIGGER,
      triggerNodeId,
      initialData = {},
    } = event.data as Partial<WorkflowEventData>;
    const inngestEventId = event.id;
    if (!inngestEventId || !workflowId) {
      throw new NonRetriableError("The event has no id or workflow id");
    }

    const { executionId, userId, plan, edges } = await step.run(
      "prepare",
      async () => {
        const workflow = await prisma.workflow.findUnique({
          where: { id: workflowId },
          include: { nodes: true, connections: true },
        });
        if (!workflow) throw new NonRetriableError("Workflow not found");

        const execution = await prisma.execution.upsert({
          where: { inngestEventId },
          create: { inngestEventId, workflowId },
          update: {},
        });

        const edges = workflow.connections.map((connection) => ({
          source: connection.fromNodeId,
          target: connection.toNodeId,
          sourceHandle: connection.fromOutput,
        }));
        const triggerIds = workflow.nodes
          .filter(
            (node) =>
              node.type === triggerType &&
              (!triggerNodeId || node.id === triggerNodeId),
          )
          .map((node) => node.id);
        if (triggerIds.length === 0) {
          throw new NonRetriableError(
            "The workflow no longer has the trigger that started this run",
          );
        }

        return {
          executionId: execution.id,
          userId: workflow.userId,
          edges,
          plan: planExecution(workflow.nodes, edges, triggerIds).map(
            ({ id, type, data }, position) => ({ id, type, data, position }),
          ),
        };
      },
    );

    const publishStatus = (
      nodeId: string,
      status: "loading" | "success" | "error",
    ) =>
      publish(
        workflowChannel(workflowId)["node-status"]({
          executionId,
          nodeId,
          status,
        }),
      );

    const { context, skipped } = await runPlan({
      plan,
      edges,
      initialContext: initialData,
      runNode: async (node, context) => {
        await publishStatus(node.id, "loading");
        try {
          const result = await step.run(`${node.type} ${node.id}`, async () => {
            const nodeRun = await prisma.nodeRun.upsert({
              where: { executionId_nodeId: { executionId, nodeId: node.id } },
              create: {
                executionId,
                nodeId: node.id,
                nodeType: node.type,
                position: node.position,
              },
              // A retry: start this node's record again.
              update: {
                status: NodeRunStatus.RUNNING,
                startedAt: new Date(),
                finishedAt: null,
                error: null,
                attempts: { increment: 1 },
              },
            });

            try {
              const result = await executorRegistry[node.type]({
                data: (node.data ?? {}) as Record<string, unknown>,
                userId,
                context,
                idempotencyKey: `${executionId}-${node.id}`,
              });
              // The node keeps running until its pause is over.
              if (result.sleepMs !== undefined) return result;
              await prisma.nodeRun.update({
                where: { id: nodeRun.id },
                data: {
                  status: NodeRunStatus.SUCCESS,
                  finishedAt: new Date(),
                  branch: result.branch,
                  output: result.output?.value as object | undefined,
                },
              });
              return result;
            } catch (error) {
              await prisma.nodeRun.update({
                where: { id: nodeRun.id },
                data: {
                  status: NodeRunStatus.FAILED,
                  finishedAt: new Date(),
                  error: getErrorMessage(error),
                },
              });
              // A broken template fails the same way every time.
              throw error instanceof TemplateError
                ? new NonRetriableError(error.message, { cause: error })
                : error;
            }
          });
          if (result.sleepMs !== undefined) {
            await step.sleep(`${node.type} ${node.id} pause`, result.sleepMs);
            await step.run(`${node.type} ${node.id} resume`, () =>
              prisma.nodeRun.updateMany({
                where: { executionId, nodeId: node.id },
                data: { status: NodeRunStatus.SUCCESS, finishedAt: new Date() },
              }),
            );
          }
          await publishStatus(node.id, "success");
          return result as NodeResult;
        } catch (error) {
          await publishStatus(node.id, "error");
          throw error;
        }
      },
    });

    await step.run("finish", async () => {
      await prisma.$transaction([
        prisma.nodeRun.createMany({
          data: skipped.map((node) => ({
            executionId,
            nodeId: node.id,
            nodeType: node.type,
            position: node.position,
            status: NodeRunStatus.SKIPPED,
            finishedAt: new Date(),
          })),
          skipDuplicates: true,
        }),
        prisma.execution.update({
          where: { id: executionId },
          data: {
            status: ExecutionStatus.SUCCESS,
            finishedAt: new Date(),
            output: context as object,
          },
        }),
      ]);
    });

    return { workflowId, executionId };
  },
);
