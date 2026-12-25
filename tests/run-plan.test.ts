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

  it("shows a node only the outputs of nodes that lead to it", async () => {
    const { contexts, context } = await run(
      ["trigger", "a", "b", "join"],
      [
        edge("trigger", "a"),
        edge("trigger", "b"),
        edge("a", "join"),
        edge("b", "join"),
      ],
      {
        a: { output: { name: "first", value: 1 } },
        b: { output: { name: "second", value: 2 } },
      },
    );
    expect(contexts.b).toEqual({ start: true });
    expect(contexts.join).toEqual({ start: true, first: 1, second: 2 });
    expect(context).toEqual({ start: true, first: 1, second: 2 });
  });

  it("follows the error output only after a failure", async () => {
    const edges = [edge("a", "next"), edge("a", "rescue", "error")];
    const ids = ["a", "next", "rescue"];
    expect((await run(ids, edges)).ran).toEqual(["a", "next"]);
    const failed = await run(ids, edges, { a: { branch: "error" } });
    expect(failed.ran).toEqual(["a", "rescue"]);
    expect(failed.skipped).toEqual(["next"]);
  });

  it("runs independent branches at the same time", async () => {
    const nodes = ["trigger", "slow", "fast", "after-fast", "join"];
    const edges = [
      edge("trigger", "slow"),
      edge("trigger", "fast"),
      edge("fast", "after-fast"),
      edge("slow", "join"),
      edge("after-fast", "join"),
    ];
    const events: string[] = [];
    let finishSlow = () => {};
    await runPlan({
      plan: planExecution(
        nodes.map((id) => ({ id })),
        edges,
        ["trigger"],
      ),
      edges,
      initialContext: {},
      runNode: async ({ id }) => {
        events.push(`start ${id}`);
        // The slow node only finishes once the other branch is done.
        if (id === "slow") {
          await new Promise<void>((resolve) => {
            finishSlow = resolve;
          });
        }
        if (id === "after-fast") finishSlow();
        events.push(`end ${id}`);
        return {};
      },
    });
    expect(events.indexOf("start fast")).toBeLessThan(
      events.indexOf("end slow"),
    );
    expect(events.at(-2)).toBe("start join");
  });

  it("finishes other branches before it reports a failure", async () => {
    const ran: string[] = [];
    const edges = [
      edge("trigger", "bad"),
      edge("bad", "after-bad"),
      edge("trigger", "good"),
      edge("good", "after-good"),
    ];
    await expect(
      runPlan({
        plan: planExecution(
          ["trigger", "bad", "after-bad", "good", "after-good"].map((id) => ({
            id,
          })),
          edges,
          ["trigger"],
        ),
        edges,
        initialContext: {},
        runNode: async ({ id }) => {
          ran.push(id);
          if (id === "bad") throw new Error("failed");
          return {};
        },
      }),
    ).rejects.toThrow("failed");
    expect(ran).toEqual(["trigger", "bad", "good", "after-good"]);
  });
});
