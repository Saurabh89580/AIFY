import { expect, it } from "vitest";
import {
  type FinishedNode,
  selectReusableResults,
} from "@/features/executions/engine/reuse-results";

const node = (id: string, type = "HTTP_REQUEST") => ({
  id,
  type,
  data: { variableName: id },
});
const finished = (
  nodeId: string,
  change: Partial<FinishedNode> = {},
): FinishedNode => ({
  nodeId,
  nodeType: "HTTP_REQUEST",
  output: 1,
  branch: null,
  ...change,
});
const edges = [
  { source: "a", target: "b" },
  { source: "b", target: "c" },
];

it("keeps the finished nodes and runs the failed one and those after it", () => {
  const plan = [node("a"), node("b"), node("c")];
  expect(selectReusableResults(plan, edges, [finished("a")])).toEqual({
    a: { output: { name: "a", value: 1 } },
  });
});

it("keeps the branch that was taken", () => {
  const plan = [node("a", "CONDITION"), node("b")];
  const previous = finished("a", {
    nodeType: "CONDITION",
    output: null,
    branch: "true",
  });
  expect(selectReusableResults(plan, edges, [previous])).toEqual({
    a: { branch: "true" },
  });
});

it("runs everything after a node that was added or replaced", () => {
  const all = [finished("a"), finished("b"), finished("c")];
  const replaced = [node("a"), node("b", "CODE"), node("c")];
  expect(Object.keys(selectReusableResults(replaced, edges, all))).toEqual([
    "a",
  ]);
  const added = [node("a"), node("b"), node("c")];
  expect(
    Object.keys(selectReusableResults(added, edges, [all[0], all[2]])),
  ).toEqual(["a"]);
});

it("ignores edges from triggers that aren't part of the run", () => {
  const plan = [node("b"), node("c")];
  expect(
    Object.keys(
      selectReusableResults(plan, edges, [finished("b"), finished("c")]),
    ),
  ).toEqual(["b", "c"]);
});
