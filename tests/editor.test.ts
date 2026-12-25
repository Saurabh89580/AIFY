import type { Edge, Node } from "@xyflow/react";
import { describe, expect, it } from "vitest";
import {
  cloneGraph,
  copySelection,
  withoutManualTriggers,
} from "@/features/editor/lib/clipboard";
import {
  type Graph,
  graphKey,
  restoreNodes,
  toGraph,
} from "@/features/editor/lib/graph";
import {
  createHistory,
  MAX_STEPS,
  record,
  redo,
  undo,
} from "@/features/editor/lib/history";
import { layoutGraph } from "@/features/editor/lib/layout";
import { searchNodes } from "@/features/editor/lib/search-nodes";
import { getShortcut } from "@/features/editor/lib/shortcuts";
import { NodeType } from "@/generated/prisma";

const node = (id: string, options: Partial<Node> = {}): Node => ({
  id,
  type: NodeType.HTTP_REQUEST,
  position: { x: 0, y: 0 },
  data: {},
  ...options,
});
const edge = (source: string, target: string): Edge => ({
  id: `${source}-${target}`,
  source,
  target,
  sourceHandle: "source-1",
  targetHandle: "target-1",
});
const graphAt = (x: number): Graph =>
  toGraph([node("a", { position: { x, y: 0 } })], []);

describe("graphKey", () => {
  const key = (nodes: Node[], edges: Edge[] = []) =>
    graphKey(toGraph(nodes, edges));

  it("ignores selection, measurements, order and edge ids", () => {
    const moved = node("a", { selected: true, measured: { width: 9 } });
    expect(key([moved, node("b")], [edge("a", "b")])).toBe(
      key([node("b"), node("a")], [{ ...edge("a", "b"), id: "other" }]),
    );
  });

  it("ignores the key order of settings, at every level", () => {
    expect(key([node("a", { data: { x: 1, y: { b: 1, a: 2 } } })])).toBe(
      key([node("a", { data: { y: { a: 2, b: 1 }, x: 1 } })]),
    );
  });

  it("treats a missing handle as the stored default", () => {
    const plain = { id: "1", source: "a", target: "b" };
    const stored = { ...plain, sourceHandle: "main", targetHandle: "main" };
    expect(key([], [plain])).toBe(key([], [stored]));
  });

  it("sees changes to the position, settings, type and connections", () => {
    const original = key([node("a"), node("b")]);
    const changes = [
      key([node("a", { position: { x: 1, y: 0 } }), node("b")]),
      key([node("a", { data: { url: "x" } }), node("b")]),
      key([node("a", { type: NodeType.CODE }), node("b")]),
      key([node("a"), node("b")], [edge("a", "b")]),
      key([node("a")]),
    ];
    for (const change of changes) expect(change).not.toBe(original);
  });
});

describe("restoreNodes", () => {
  it("restores saved values and keeps the size of nodes on the canvas", () => {
    const measured = { width: 60, height: 60 };
    const current = [node("a", { measured, data: { url: "new" } }), node("c")];
    const restored = restoreNodes(
      current,
      toGraph([node("a", { data: { url: "old" } }), node("b")], []),
    );
    expect(restored.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(restored[0]).toMatchObject({ measured, data: { url: "old" } });
  });
});

describe("history", () => {
  it("goes back and forward", () => {
    const history = record(createHistory(graphAt(0)), graphAt(1));
    const undone = undo(history);
    expect(undone.present).toEqual(graphAt(0));
    expect(redo(undone)).toEqual(history);
  });

  it("does nothing at either end", () => {
    const history = createHistory(graphAt(0));
    expect(undo(history)).toBe(history);
    expect(redo(history)).toBe(history);
  });

  it("ignores a graph that didn't change", () => {
    const history = createHistory(graphAt(0));
    expect(record(history, graphAt(0))).toBe(history);
  });

  it("drops the undone steps after a new change", () => {
    const undone = undo(record(createHistory(graphAt(0)), graphAt(1)));
    expect(record(undone, graphAt(2)).future).toEqual([]);
  });

  it("keeps the latest 50 steps", () => {
    let history = createHistory(graphAt(0));
    for (let x = 1; x <= MAX_STEPS + 5; x++)
      history = record(history, graphAt(x));
    expect(history.past).toHaveLength(MAX_STEPS);
    expect(history.past[0]).toEqual(graphAt(5));
  });
});

describe("layoutGraph", () => {
  const measured = { width: 60, height: 60 };
  const nodes = ["a", "b", "c", "d"].map((id) => node(id, { measured }));

  it("places every node to the right of the nodes before it", () => {
    const edges = [edge("a", "b"), edge("a", "c"), edge("b", "d")];
    const positions = layoutGraph(nodes, edges);
    const x = (id: string) => positions.get(id)?.x ?? Number.NaN;
    for (const { source, target } of edges) {
      expect(x(target)).toBeGreaterThan(x(source) + measured.width);
    }
  });

  it("keeps unconnected nodes apart and on the grid", () => {
    const positions = [...layoutGraph(nodes, []).values()];
    expect(new Set(positions.map(({ x, y }) => `${x},${y}`)).size).toBe(4);
    for (const { x, y } of positions) {
      expect([Math.abs(x % 10), Math.abs(y % 10)]).toEqual([0, 0]);
    }
  });

  it("accepts an empty canvas and nodes that aren't measured yet", () => {
    expect(layoutGraph([], []).size).toBe(0);
    expect(layoutGraph([node("a")], []).get("a")).toEqual({ x: 0, y: 0 });
  });
});

describe("clipboard", () => {
  const nodes = [
    node("a", { selected: true, data: { nested: { value: 1 } } }),
    node("b", { selected: true }),
    node("c"),
    node("start", { selected: true, type: NodeType.INITIAL }),
  ];

  it("copies selected nodes and only the connections between them", () => {
    const copy = copySelection(nodes, [edge("a", "b"), edge("b", "c")]);
    expect(copy.nodes.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(copy.edges.map(({ id }) => id)).toEqual(["a-b"]);
  });

  it("gives copies new ids, a new place and their own settings", () => {
    let count = 0;
    const original = copySelection(nodes, [edge("a", "b")]);
    const copy = cloneGraph(original, () => `new-${++count}`);
    expect(copy.nodes.map(({ id }) => id)).toEqual(["new-1", "new-2"]);
    expect(copy.nodes[0].position).toEqual({ x: 40, y: 40 });
    expect(copy.nodes[0].data).toEqual(original.nodes[0].data);
    expect(copy.nodes[0].data.nested).not.toBe(original.nodes[0].data.nested);
    expect(copy.edges[0]).toMatchObject({
      id: "new-3",
      source: "new-1",
      target: "new-2",
      sourceHandle: "source-1",
    });
  });

  it("leaves out manual triggers with their connections", () => {
    const graph = toGraph(
      [node("t", { type: NodeType.MANUAL_TRIGGER }), node("a"), node("b")],
      [edge("t", "a"), edge("a", "b")],
    );
    const result = withoutManualTriggers(graph);
    expect(result.nodes.map(({ id }) => id)).toEqual(["a", "b"]);
    expect(result.edges.map(({ id }) => id)).toEqual(["a-b"]);
  });
});

describe("getShortcut", () => {
  const press = (key: string, modifiers = {}) =>
    getShortcut({
      key,
      ctrlKey: false,
      metaKey: false,
      shiftKey: false,
      altKey: false,
      ...modifiers,
    });

  it("knows the shortcuts of both platforms", () => {
    for (const modifier of [{ ctrlKey: true }, { metaKey: true }]) {
      expect(press("s", modifier)).toBe("save");
      expect(press("z", modifier)).toBe("undo");
      expect(press("Z", { ...modifier, shiftKey: true })).toBe("redo");
      expect(press("c", modifier)).toBe("copy");
      expect(press("v", modifier)).toBe("paste");
      expect(press("d", modifier)).toBe("duplicate");
    }
    expect(press("y", { ctrlKey: true })).toBe("redo");
  });

  it("leaves other keys to the browser", () => {
    expect(press("z")).toBeUndefined();
    expect(press("y", { metaKey: true })).toBeUndefined();
    expect(press("C", { ctrlKey: true, shiftKey: true })).toBeUndefined();
    expect(press("z", { ctrlKey: true, altKey: true })).toBeUndefined();
  });
});

describe("searchNodes", () => {
  it("lists names before descriptions", () => {
    expect(searchNodes(" CODE ")[0]).toBe(NodeType.CODE);
    expect(searchNodes("if")[0]).toBe(NodeType.CONDITION);
  });

  it("searches descriptions", () => {
    expect(searchNodes("javascript")).toEqual([NodeType.CODE]);
  });

  it("returns nothing without a match", () => {
    expect(searchNodes("zzz")).toEqual([]);
  });
});
