import { describe, expect, it } from "vitest";
import {
  CyclicWorkflowError,
  planExecution,
  topologicalSort,
  wouldCreateCycle,
} from "@/features/executions/engine/graph";

const nodes = (...ids: string[]) => ids.map((id) => ({ id }));
const edge = (source: string, target: string) => ({ source, target });
const ids = (sorted: { id: string }[]) => sorted.map(({ id }) => id);

describe("topologicalSort", () => {
  it("puts every node after the nodes it depends on", () => {
    const edges = [
      edge("a", "b"),
      edge("a", "c"),
      edge("b", "d"),
      edge("c", "d"),
    ];
    const sorted = ids(topologicalSort(nodes("d", "c", "b", "a"), edges));
    expect(sorted).toHaveLength(4);
    for (const { source, target } of edges) {
      expect(sorted.indexOf(source)).toBeLessThan(sorted.indexOf(target));
    }
  });

  it("rejects loops", () => {
    expect(() =>
      topologicalSort(nodes("a", "b"), [edge("a", "b"), edge("b", "a")]),
    ).toThrow(CyclicWorkflowError);
    expect(() => topologicalSort(nodes("a"), [edge("a", "a")])).toThrow(
      CyclicWorkflowError,
    );
  });
});

describe("planExecution", () => {
  it("leaves out nodes the trigger doesn't lead to", () => {
    const plan = planExecution(
      nodes("manual", "stripe", "shared", "stripe-only", "loose"),
      [
        edge("manual", "shared"),
        edge("stripe", "shared"),
        edge("stripe", "stripe-only"),
      ],
      ["manual"],
    );
    expect(ids(plan)).toEqual(["manual", "shared"]);
  });
});

describe("wouldCreateCycle", () => {
  const edges = [edge("a", "b"), edge("b", "c")];

  it("finds loops of any length", () => {
    expect(wouldCreateCycle(edges, edge("c", "a"))).toBe(true);
    expect(wouldCreateCycle(edges, edge("a", "a"))).toBe(true);
  });

  it("allows a second path in the same direction", () => {
    expect(wouldCreateCycle(edges, edge("a", "c"))).toBe(false);
  });
});
