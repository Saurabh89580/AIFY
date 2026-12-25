import { type Graph, graphKey } from "./graph";

export const MAX_STEPS = 50;

export interface History {
  past: Graph[];
  present: Graph;
  future: Graph[];
}

export const createHistory = (present: Graph): History => ({
  past: [],
  present,
  future: [],
});

/** Adds a step, unless nothing that is saved has changed. */
export const record = (history: History, graph: Graph): History => {
  if (graphKey(history.present) === graphKey(graph)) return history;
  return {
    past: [...history.past, history.present].slice(-MAX_STEPS),
    present: graph,
    future: [],
  };
};

export const undo = (history: History): History => {
  const previous = history.past.at(-1);
  if (!previous) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
};

export const redo = (history: History): History => {
  const [next, ...future] = history.future;
  if (!next) return history;
  return { past: [...history.past, history.present], present: next, future };
};
