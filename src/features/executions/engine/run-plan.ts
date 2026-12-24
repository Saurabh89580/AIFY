import type { GraphEdge, GraphNode } from "./graph";

export type WorkflowContext = Record<string, unknown>;

export interface NodeResult {
  /** Merged into the context under `name`, where later nodes can read it. */
  output?: { name: string; value: unknown };
  /** For branching nodes: the only output whose edges are followed. */
  branch?: string;
  /** Pauses the run for this long after the node. */
  sleepMs?: number;
}

interface RunPlanOptions<T extends GraphNode> {
  /** Nodes in execution order, see `planExecution`. */
  plan: T[];
  edges: GraphEdge[];
  initialContext: WorkflowContext;
  runNode: (node: T, context: WorkflowContext) => Promise<NodeResult>;
}

/**
 * Runs the plan node by node. A node runs when at least one edge into it is
 * live: its source ran and, if the source branched, the edge leaves from the
 * branch that was taken. Everything else is reported as skipped.
 */
export const runPlan = async <T extends GraphNode>({
  plan,
  edges,
  initialContext,
  runNode,
}: RunPlanOptions<T>) => {
  const plannedIds = new Set(plan.map((node) => node.id));
  const incoming = new Map<string, GraphEdge[]>();
  for (const edge of edges) {
    if (!plannedIds.has(edge.source)) continue;
    incoming.set(edge.target, [...(incoming.get(edge.target) ?? []), edge]);
  }

  let context = initialContext;
  const results = new Map<string, NodeResult>();
  const skipped: T[] = [];

  for (const node of plan) {
    const nodeEdges = incoming.get(node.id);
    const isLive =
      !nodeEdges ||
      nodeEdges.some((edge) => {
        const source = results.get(edge.source);
        return (
          source !== undefined &&
          (source.branch === undefined || source.branch === edge.sourceHandle)
        );
      });

    if (!isLive) {
      skipped.push(node);
      continue;
    }

    const result = await runNode(node, context);
    results.set(node.id, result);
    if (result.output) {
      context = { ...context, [result.output.name]: result.output.value };
    }
  }

  return { context, skipped };
};
