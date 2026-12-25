import type { GraphEdge } from "./graph";
import type { NodeResult } from "./run-plan";

interface PlannedNode {
  id: string;
  type: string;
  data: unknown;
}

/** A node that finished successfully in the run that is tried again. */
export interface FinishedNode {
  nodeId: string;
  nodeType: string;
  output: unknown;
  branch: string | null;
}

/**
 * Picks the results that a retry can keep. A node keeps its result when it
 * succeeded, is still the same type of node, and so did and is every node
 * before it on the way. Everything after a change or a failure runs again.
 *
 * `plan` must be in execution order.
 */
export const selectReusableResults = (
  plan: PlannedNode[],
  edges: GraphEdge[],
  finished: FinishedNode[],
) => {
  const plannedIds = new Set(plan.map(({ id }) => id));
  const finishedById = new Map(finished.map((node) => [node.nodeId, node]));
  const reusable: Record<string, NodeResult> = {};
  /** Nodes that will run again, or whose result can no longer be trusted. */
  const changed = new Set<string>();

  for (const { id, type, data } of plan) {
    const previous = finishedById.get(id);
    const dependsOnChange = edges.some(
      ({ source, target }) =>
        target === id && plannedIds.has(source) && changed.has(source),
    );
    if (previous?.nodeType !== type || dependsOnChange) {
      changed.add(id);
      continue;
    }

    const { variableName } = (data ?? {}) as { variableName?: unknown };
    reusable[id] = {
      ...(typeof variableName === "string" &&
        previous.output !== null && {
          output: { name: variableName, value: previous.output },
        }),
      ...(previous.branch !== null && { branch: previous.branch }),
    };
  }
  return reusable;
};
