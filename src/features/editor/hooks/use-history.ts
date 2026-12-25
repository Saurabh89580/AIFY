import type { Edge, Node } from "@xyflow/react";
import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import { type Graph, restoreNodes, toGraph } from "../lib/graph";
import {
  createHistory,
  type History,
  record,
  redo,
  undo,
} from "../lib/history";

// Deleting a node changes nodes and edges separately. This makes it one step.
const SETTLE_MS = 150;

interface HistoryOptions {
  nodes: Node[];
  edges: Edge[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
}

/**
 * Undo and redo for the canvas. It watches the graph instead of the actions, so
 * it also covers nodes and settings that are changed through React Flow.
 */
export const useHistory = ({
  nodes,
  edges,
  setNodes,
  setEdges,
}: HistoryOptions) => {
  const [history, setHistory] = useState(() =>
    createHistory(toGraph(nodes, edges)),
  );
  const isDragging = nodes.some((node) => node.dragging);

  useEffect(() => {
    if (isDragging) return;
    const timer = setTimeout(
      () => setHistory((current) => record(current, toGraph(nodes, edges))),
      SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [nodes, edges, isDragging]);

  const show = (graph: Graph) => {
    setNodes((current) => restoreNodes(current, graph));
    setEdges(graph.edges);
  };

  const move = (step: (history: History) => History) => {
    if (isDragging) return;
    // Include a change that hasn't settled yet.
    const current = record(history, toGraph(nodes, edges));
    const next = step(current);
    setHistory(next);
    if (next !== current) show(next.present);
  };

  return {
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    undo: () => move(undo),
    redo: () => move(redo),
  };
};
