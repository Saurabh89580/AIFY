import { TRPCError } from "@trpc/server";
import z from "zod";
import { TEMPLATES } from "@/features/templates/templates";
import prisma from "@/lib/db";
import { protectedProcedure } from "@/trpc/init";
import { countNodes, hasSchedule, startsByItself, withNewIds } from "../graph";
import { type WorkflowGraph, workflowGraphSchema } from "../graph-schema";
import { parseWorkflowFile, WorkflowFileError } from "../workflow-file";
import { createWorkflow, saveWorkflow } from "./save-workflow";

const readFile = (text: string) => {
  try {
    return parseWorkflowFile(text);
  } catch (error) {
    if (!(error instanceof WorkflowFileError)) throw error;
    throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
  }
};

/** Version history and the ways to create a workflow from an existing graph. */
export const libraryProcedures = {
  getVersions: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const versions = await prisma.workflowVersion.findMany({
        where: { workflow: { id: input.id, userId: ctx.auth.user.id } },
        orderBy: { createdAt: "desc" },
      });
      return versions.map(({ id, createdAt, graph }) => ({
        id,
        createdAt,
        nodeCount: countNodes(graph as WorkflowGraph),
      }));
    }),

  restoreVersion: protectedProcedure
    .input(z.object({ versionId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.auth.user.id;
      const { workflowId, graph } =
        await prisma.workflowVersion.findFirstOrThrow({
          where: { id: input.versionId, workflow: { userId } },
        });
      return saveWorkflow(
        { id: workflowId, userId },
        workflowGraphSchema.parse(graph),
      );
    }),

  duplicate: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.auth.user.id;
      const original = await prisma.workflow.findUniqueOrThrow({
        where: { id: input.id, userId },
        include: { nodes: true, connections: true },
      });
      const graph = workflowGraphSchema.parse({
        nodes: original.nodes,
        edges: original.connections.map((connection) => ({
          source: connection.fromNodeId,
          target: connection.toNodeId,
          sourceHandle: connection.fromOutput,
          targetHandle: connection.toInput,
        })),
      });
      return createWorkflow(
        {
          name: `Copy of ${original.name}`,
          userId,
          isActive: !startsByItself(graph),
        },
        withNewIds(graph),
      );
    }),

  importFile: protectedProcedure
    .input(z.object({ content: z.string() }))
    .mutation(({ ctx, input }) => {
      const { name, graph } = readFile(input.content);
      return createWorkflow(
        { name, userId: ctx.auth.user.id, isActive: !hasSchedule(graph) },
        withNewIds(graph),
      );
    }),

  createFromTemplate: protectedProcedure
    .input(z.object({ templateId: z.string() }))
    .mutation(({ ctx, input }) => {
      const template = TEMPLATES.find(({ id }) => id === input.templateId);
      if (!template) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Unknown template" });
      }
      const { title, graph } = template;
      return createWorkflow(
        {
          name: title,
          userId: ctx.auth.user.id,
          isActive: !hasSchedule(graph),
        },
        withNewIds(graph),
      );
    }),
};
