import type { Edge, Node } from "@xyflow/react";
import { NodeType } from "@/generated/prisma";
import { type Graph, toGraph } from "./graph";

export const PASTE_OFFSET = 40;

/** The selected nodes and the connections between them. */
export const copySelection = (nodes: Node[], edges: Edge[]): Graph => {
  const selected = nodes.filter(
    (node) => node.selected && node.type !== NodeType.INITIAL,
  );
  const ids = new Set(selected.map((node) => node.id));
  return toGraph(
    selected,
    edges.filter(({ source, target }) => ids.has(source) && ids.has(target)),
  );
};

/** Copies with new ids, moved so that they don't cover the originals. */
export const cloneGraph = (graph: Graph, createId: () => string): Graph => {
  const newIds = new Map(graph.nodes.map((node) => [node.id, createId()]));
  const newId = (id: string) => newIds.get(id) ?? id;
  return {
    nodes: graph.nodes.map((node) => ({
      ...node,
      id: newId(node.id),
      position: {
        x: node.position.x + PASTE_OFFSET,
        y: node.position.y + PASTE_OFFSET,
      },
      data: structuredClone(node.data),
    })),
    edges: graph.edges.map((edge) => ({
      ...edge,
      id: createId(),
      source: newId(edge.source),
      target: newId(edge.target),
    })),
  };
};

export const withoutManualTriggers = (graph: Graph): Graph => {
  const nodes = graph.nodes.filter(
    (node) => node.type !== NodeType.MANUAL_TRIGGER,
  );
  const ids = new Set(nodes.map((node) => node.id));
  return {
    nodes,
    edges: graph.edges.filter(
      ({ source, target }) => ids.has(source) && ids.has(target),
    ),
  };
};
