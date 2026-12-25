import { NonRetriableError, referenceFunction } from "inngest";
import { planExecution } from "@/features/executions/engine/graph";
import { selectReusableResults } from "@/features/executions/engine/reuse-results";
import { ERROR_OUTPUT, runPlan } from "@/features/executions/engine/run-plan";
import { TemplateError } from "@/features/executions/engine/template";
import { executorRegistry } from "@/features/executions/lib/executor-registry";
import type { NodeResult } from "@/features/executions/types";
import { ExecutionStatus, NodeRunStatus, NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { type NodeStatusMessage, workflowChannel } from "./channel";
import { inngest } from "./client";
import type { WorkflowEventData } from "./send";

const FUNCTION_ID = "execute-workflow";
/** How many runs a Run workflow node has going at the same time. */
const PARALLEL_RUNS = 5;
const MAX_OUTPUT_LENGTH = 50_000;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

/** What a workflow hands back to the workflow that ran it. */
const getOutput = (
  context: Record<string, unknown>,
  initialData: Record<string, unknown>,
) => {
  const output = Object.fromEntries(
    Object.entries(context).filter(([name]) => !(name in initialData)),
  );
  return JSON.stringify(output).length > MAX_OUTPUT_LENGTH
    ? { error: "The result is larger than the 50 KB limit" }
    : output;
};

export const executeWorkflow = inngest.createFunction(
  {
    id: FUNCTION_ID,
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
      retryOf,
      callers = [],
      isListItem = false,
    } = event.data as Partial<WorkflowEventData>;
    const inngestEventId = event.id;
    if (!inngestEventId || !workflowId) {
      throw new NonRetriableError("The event has no id or workflow id");
    }

    const { executionId, userId, plan, edges, reusable } = await step.run(
      "prepare",
      async () => {
        const workflow = await prisma.workflow.findUnique({
          where: { id: workflowId },
          include: { nodes: true, connections: true },
        });
        if (!workflow) throw new NonRetriableError("Workflow not found");

        const execution = await prisma.execution.upsert({
          where: { inngestEventId },
          create: {
            inngestEventId,
            workflowId,
            triggerType,
            triggerNodeId,
            triggerData: initialData as object,
          },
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
        const plan = planExecution(workflow.nodes, edges, triggerIds).map(
          ({ id, type, data }, position) => ({ id, type, data, position }),
        );

        const finished = retryOf
          ? await prisma.nodeRun.findMany({
              where: {
                executionId: retryOf,
                status: NodeRunStatus.SUCCESS,
                execution: { workflowId },
              },
            })
          : [];
        const reusable = selectReusableResults(plan, edges, finished);
        await prisma.nodeRun.createMany({
          data: plan
            .filter(({ id }) => id in reusable)
            .map(({ id, type, position }) => ({
              executionId: execution.id,
              nodeId: id,
              nodeType: type,
              position,
              status: NodeRunStatus.SUCCESS,
              attempts: 0,
              branch: reusable[id].branch,
              output: reusable[id].output?.value as object | undefined,
              finishedAt: new Date(),
            })),
          skipDuplicates: true,
        });

        return {
          executionId: execution.id,
          userId: workflow.userId,
          edges,
          plan,
          reusable,
        };
      },
    );

    /** Call it inside a step. The canvas can miss one, so it never fails. */
    const publishStatus = async (
      nodeId: string,
      status: NodeStatusMessage["status"],
    ) => {
      try {
        await publish(
          workflowChannel(workflowId)["node-status"]({
            executionId,
            nodeId,
            status,
          }),
        );
      } catch (error) {
        console.warn("Couldn't publish a node status", error);
      }
    };

    const finishNode = async (nodeId: string, result: NodeResult) => {
      await prisma.nodeRun.updateMany({
        where: { executionId, nodeId },
        data: {
          status: NodeRunStatus.SUCCESS,
          finishedAt: new Date(),
          branch: result.branch,
          output: result.output?.value as object | undefined,
        },
      });
      await publishStatus(nodeId, "success");
    };

    const failNode = async (nodeId: string, error: unknown) => {
      await prisma.nodeRun.updateMany({
        where: { executionId, nodeId },
        data: {
          status: NodeRunStatus.FAILED,
          finishedAt: new Date(),
          error: getErrorMessage(error),
        },
      });
      await publishStatus(nodeId, "error");
    };

    /** Runs another workflow for each input, and waits for the results. */
    const runWorkflows = async (
      stepName: string,
      { workflowId: childId, inputs }: NonNullable<NodeResult["runWorkflow"]>,
      isList: boolean,
    ) => {
      const results: unknown[] = [];
      for (let start = 0; start < inputs.length; start += PARALLEL_RUNS) {
        const batch = await Promise.all(
          inputs.slice(start, start + PARALLEL_RUNS).map((input, index) =>
            step.invoke(`${stepName} run ${start + index + 1}`, {
              function: referenceFunction({ functionId: FUNCTION_ID }),
              data: {
                workflowId: childId,
                triggerType: NodeType.MANUAL_TRIGGER,
                initialData: { input },
                callers: [...callers, workflowId],
                isListItem: isListItem || isList,
              } satisfies WorkflowEventData,
            }),
          ),
        );
        for (const run of batch) {
          results.push((run as { output: unknown }).output);
        }
      }
      return results;
    };

    type PlannedNode = (typeof plan)[number];

    const runNode = async (
      node: PlannedNode,
      context: Record<string, unknown>,
    ): Promise<NodeResult> => {
      const stepName = `${node.type} ${node.id}`;
      const result = (await step.run(stepName, async () => {
        await publishStatus(node.id, "loading");
        await prisma.nodeRun.upsert({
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
            callers: [...callers, workflowId],
            isListItem,
          });
          // A node with more to do below keeps running until that is done.
          if (result.sleepMs === undefined && !result.runWorkflow) {
            await finishNode(node.id, result);
          }
          return result;
        } catch (error) {
          await failNode(node.id, error);
          // A broken template fails the same way every time.
          throw error instanceof TemplateError
            ? new NonRetriableError(error.message, { cause: error })
            : error;
        }
      })) as NodeResult;

      if (result.sleepMs !== undefined) {
        await step.sleep(`${stepName} pause`, result.sleepMs);
        await step.run(`${stepName} resume`, () => finishNode(node.id, result));
      }

      if (result.runWorkflow) {
        const { variableName, isList } = result.runWorkflow;
        try {
          const results = await runWorkflows(
            stepName,
            result.runWorkflow,
            isList,
          );
          const finalResult: NodeResult = {
            output: {
              name: variableName,
              value: isList ? { results } : { result: results[0] },
            },
          };
          await step.run(`${stepName} finish`, () =>
            finishNode(node.id, finalResult),
          );
          return finalResult;
        } catch (error) {
          await step.run(`${stepName} fail`, () => failNode(node.id, error));
          throw error;
        }
      }
      return result;
    };

    const { context, skipped } = await runPlan({
      plan,
      edges,
      initialContext: initialData,
      runNode: async (node, context) => {
        const kept = reusable[node.id] as NodeResult | undefined;
        if (kept) return kept;
        try {
          return await runNode(node, context);
        } catch (error) {
          // Its retries are used up. Stop here, or continue on the error output.
          const { onError } = (node.data ?? {}) as { onError?: unknown };
          if (onError !== "branch") throw error;
          await step.run(`${node.type} ${node.id} error output`, () =>
            prisma.nodeRun.updateMany({
              where: { executionId, nodeId: node.id },
              data: { branch: ERROR_OUTPUT },
            }),
          );
          return {
            branch: ERROR_OUTPUT,
            output: {
              name: "error",
              value: { message: getErrorMessage(error), node: node.type },
            },
          };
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

    return {
      workflowId,
      executionId,
      output: callers.length > 0 ? getOutput(context, initialData) : undefined,
    };
  },
);
