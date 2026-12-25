import z from "zod";
import {
  CyclicWorkflowError,
  topologicalSort,
} from "@/features/executions/engine/graph";
import { NodeType } from "@/generated/prisma";

/** What the editor sends on save. Accepts only graphs that can be executed. */
export const workflowGraphSchema = z
  .object({
    nodes: z.array(
      z.object({
        id: z.string().min(1),
        type: z.enum(NodeType),
        position: z.object({ x: z.number(), y: z.number() }),
        data: z.record(z.string(), z.any()).optional(),
      }),
    ),
    edges: z.array(
      z.object({
        source: z.string(),
        target: z.string(),
        sourceHandle: z.string().nullish(),
        targetHandle: z.string().nullish(),
      }),
    ),
  })
  .superRefine(({ nodes, edges }, ctx) => {
    const ids = new Set(nodes.map((node) => node.id));
    if (
      edges.some(({ source, target }) => !ids.has(source) || !ids.has(target))
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["edges"],
        message: "A connection points to a node that doesn't exist",
      });
      return;
    }
    try {
      topologicalSort(nodes, edges);
    } catch (error) {
      if (!(error instanceof CyclicWorkflowError)) throw error;
      ctx.addIssue({ code: "custom", path: ["edges"], message: error.message });
    }
  });

export type WorkflowGraph = z.infer<typeof workflowGraphSchema>;
