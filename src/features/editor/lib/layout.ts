import { Graph, layout } from "@dagrejs/dagre";
import type { Edge, Node, XYPosition } from "@xyflow/react";

const DEFAULT_SIZE = { width: 60, height: 60 };
const GRID = 10;
// Node names sit below the nodes and are wider than them.
const COLUMN_GAP = 140;
const ROW_GAP = 90;

const snap = (value: number) => Math.round(value / GRID) * GRID;

/** Positions that place the nodes from left to right, by node id. */
export const layoutGraph = (
  nodes: Pick<Node, "id" | "measured">[],
  edges: Pick<Edge, "source" | "target">[],
): Map<string, XYPosition> => {
  const graph = new Graph();
  graph.setGraph({ rankdir: "LR", ranksep: COLUMN_GAP, nodesep: ROW_GAP });
  graph.setDefaultEdgeLabel(() => ({}));
  for (const { id, measured } of nodes) {
    graph.setNode(id, {
      width: measured?.width ?? DEFAULT_SIZE.width,
      height: measured?.height ?? DEFAULT_SIZE.height,
    });
  }
  for (const { source, target } of edges) graph.setEdge(source, target);
  layout(graph);

  return new Map(
    nodes.map(({ id }) => {
      // dagre returns the center of a node, React Flow wants its corner.
      const { x, y, width, height } = graph.node(id);
      return [id, { x: snap(x - width / 2), y: snap(y - height / 2) }];
    }),
  );
};
