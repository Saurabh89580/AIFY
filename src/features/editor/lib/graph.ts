import type { Edge, Node } from "@xyflow/react";

/** The part of the canvas that is saved, without selection or measurements. */
export interface Graph {
  nodes: Pick<Node, "id" | "type" | "position" | "data">[];
  edges: Pick<
    Edge,
    "id" | "source" | "target" | "sourceHandle" | "targetHandle"
  >[];
}

export const toGraph = (nodes: Node[], edges: Edge[]): Graph => ({
  nodes: nodes.map(({ id, type, position, data }) => ({
    id,
    type,
    position,
    data,
  })),
  edges: edges.map(({ id, source, target, sourceHandle, targetHandle }) => ({
    id,
    source,
    target,
    sourceHandle,
    targetHandle,
  })),
});

// The database returns object keys in its own order.
const sortKeys = (_key: string, value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(
        Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)),
      )
    : value;

/**
 * Two graphs have the same key when saving them stores the same thing. Edge ids
 * are left out because the database assigns new ones.
 */
export const graphKey = ({ nodes, edges }: Graph) =>
  JSON.stringify(
    {
      nodes: nodes
        .map(({ id, type, position, data }) => ({
          id,
          type,
          x: position.x,
          y: position.y,
          data: data ?? {},
        }))
        .sort((a, b) => (a.id < b.id ? -1 : 1)),
      edges: edges
        .map(({ source, target, sourceHandle, targetHandle }) =>
          JSON.stringify([
            source,
            sourceHandle || "main",
            target,
            targetHandle || "main",
          ]),
        )
        .sort(),
    },
    sortKeys,
  );

/** Keeps the selection and size of nodes that are already on the canvas. */
export const restoreNodes = (current: Node[], graph: Graph): Node[] => {
  const existing = new Map(current.map((node) => [node.id, node]));
  return graph.nodes.map((node) => ({ ...existing.get(node.id), ...node }));
};
