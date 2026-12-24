export interface GraphNode {
  id: string;
}

export interface GraphEdge {
  source: string;
  target: string;
  /** Name of the output the edge leaves from, e.g. "true" on an If node. */
  sourceHandle?: string | null;
}

export class CyclicWorkflowError extends Error {
  constructor() {
    super("A workflow can't contain a loop");
    this.name = "CyclicWorkflowError";
  }
}

const groupTargetsBySource = (edges: GraphEdge[]) => {
  const targets = new Map<string, string[]>();
  for (const { source, target } of edges) {
    const existing = targets.get(source);
    if (existing) existing.push(target);
    else targets.set(source, [target]);
  }
  return targets;
};

const collectReachable = (startIds: string[], edges: GraphEdge[]) => {
  const targets = groupTargetsBySource(edges);
  const reachable = new Set(startIds);
  const queue = [...startIds];
  for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
    for (const target of targets.get(id) ?? []) {
      if (!reachable.has(target)) {
        reachable.add(target);
        queue.push(target);
      }
    }
  }
  return reachable;
};

/**
 * Orders nodes so that every node comes after all nodes it depends on
 * (Kahn's algorithm, O(nodes + edges)).
 */
export const topologicalSort = <T extends GraphNode>(
  nodes: T[],
  edges: GraphEdge[],
): T[] => {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const targets = groupTargetsBySource(edges);
  const incoming = new Map(nodes.map((node) => [node.id, 0]));
  for (const { target } of edges) {
    incoming.set(target, (incoming.get(target) ?? 0) + 1);
  }

  const ready = nodes.filter((node) => incoming.get(node.id) === 0);
  const sorted: T[] = [];
  // `ready` grows while it is being iterated.
  for (const node of ready) {
    sorted.push(node);
    for (const targetId of targets.get(node.id) ?? []) {
      const remaining = (incoming.get(targetId) ?? 0) - 1;
      incoming.set(targetId, remaining);
      const target = nodesById.get(targetId);
      if (remaining === 0 && target) ready.push(target);
    }
  }

  if (sorted.length !== nodes.length) throw new CyclicWorkflowError();
  return sorted;
};

/** Only the nodes connected to the trigger that fired, in execution order. */
export const planExecution = <T extends GraphNode>(
  nodes: T[],
  edges: GraphEdge[],
  triggerIds: string[],
): T[] => {
  const reachable = collectReachable(triggerIds, edges);
  return topologicalSort(
    nodes.filter((node) => reachable.has(node.id)),
    edges.filter(
      (edge) => reachable.has(edge.source) && reachable.has(edge.target),
    ),
  );
};

export const wouldCreateCycle = (
  edges: GraphEdge[],
  { source, target }: GraphEdge,
) => collectReachable([target], edges).has(source);
