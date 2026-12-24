import { describe, expect, it } from "vitest";
import { planExecution } from "@/features/executions/engine/graph";
import {
  type NodeResult,
  runPlan,
} from "@/features/executions/engine/run-plan";

const edge = (source: string, target: string, sourceHandle = "source-1") => ({
  source,
  target,
  sourceHandle,
});

const run = async (
  nodeIds: string[],
  edges: ReturnType<typeof edge>[],
  results: Record<string, NodeResult> = {},
) => {
  const ran: string[] = [];
  const contexts: Record<string, unknown> = {};
  const { context, skipped } = await runPlan({
    plan: planExecution(
      nodeIds.map((id) => ({ id })),
      edges,
      [nodeIds[0]],
    ),
    edges,
    initialContext: { start: true },
    runNode: async ({ id }, context) => {
      ran.push(id);
      contexts[id] = context;
      return results[id] ?? {};
    },
  });
  return { ran, contexts, context, skipped: skipped.map(({ id }) => id) };
};

describe("runPlan", () => {
  it("passes each output on to later nodes", async () => {
    const { contexts, context } = await run(
      ["trigger", "a", "b"],
      [edge("trigger", "a"), edge("a", "b")],
      { a: { output: { name: "first", value: 1 } } },
    );
    expect(contexts.a).toEqual({ start: true });
    expect(contexts.b).toEqual({ start: true, first: 1 });
    expect(context).toEqual({ start: true, first: 1 });
  });

  it("follows only the branch that was taken, all the way down", async () => {
    const { ran, skipped } = await run(
      ["if", "yes", "no", "after-no"],
      [
        edge("if", "yes", "true"),
        edge("if", "no", "false"),
        edge("no", "after-no"),
      ],
      { if: { branch: "true" } },
    );
    expect(ran).toEqual(["if", "yes"]);
    expect(skipped).toEqual(["no", "after-no"]);
  });

  it("runs a node where branches meet again, once", async () => {
    const { ran, skipped } = await run(
      ["if", "yes", "no", "join"],
      [
        edge("if", "yes", "true"),
        edge("if", "no", "false"),
        edge("yes", "join"),
        edge("no", "join"),
      ],
      { if: { branch: "false" } },
    );
    expect(ran).toEqual(["if", "no", "join"]);
    expect(skipped).toEqual(["yes"]);
  });

  it("ignores edges from triggers that didn't fire", async () => {
    const { ran } = await run(
      ["manual", "stripe", "a"],
      [edge("manual", "a"), edge("stripe", "a")],
    );
    expect(ran).toEqual(["manual", "a"]);
  });

  it("stops at the first node that fails", async () => {
    const ran: string[] = [];
    const plan = [{ id: "a" }, { id: "b" }];
    await expect(
      runPlan({
        plan,
        edges: [edge("a", "b")],
        initialContext: {},
        runNode: async ({ id }) => {
          ran.push(id);
          throw new Error("failed");
        },
      }),
    ).rejects.toThrow("failed");
    expect(ran).toEqual(["a"]);
  });
});
