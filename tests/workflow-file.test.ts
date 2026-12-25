import { describe, expect, it } from "vitest";
import { startsByItself, withNewIds } from "@/features/workflows/graph";
import type { WorkflowGraph } from "@/features/workflows/graph-schema";
import {
  createWorkflowFile,
  parseWorkflowFile,
} from "@/features/workflows/workflow-file";

const position = { x: 0, y: 0 };
const graph: WorkflowGraph = {
  nodes: [
    { id: "a", type: "MANUAL_TRIGGER", position, data: {} },
    {
      id: "b",
      type: "SLACK",
      position,
      data: {
        content: "Hi",
        webhookUrl: "https://hooks.slack.com/secret",
        credentialId: "credential",
      },
    },
    {
      id: "c",
      type: "RUN_WORKFLOW",
      position,
      data: { workflowId: "other", mode: "once" },
    },
  ],
  edges: [
    { source: "a", target: "b", sourceHandle: "source-1", targetHandle: "t" },
    { source: "b", target: "c", sourceHandle: "source-1", targetHandle: "t" },
  ],
};

const file = (changes: Record<string, unknown> = {}) =>
  JSON.stringify({
    format: "aify-workflow",
    version: 1,
    name: "Test",
    ...graph,
    ...changes,
  });

describe("workflow files", () => {
  it("exports without secrets and account references", () => {
    const text = createWorkflowFile("Test", graph);
    expect(text).not.toMatch(/secret|credential|workflowId/);

    const { name, graph: imported } = parseWorkflowFile(text);
    expect(name).toBe("Test");
    expect(imported.edges).toEqual(graph.edges);
    expect(imported.nodes.map(({ data }) => data)).toEqual([
      {},
      { content: "Hi" },
      { mode: "once" },
    ]);
  });

  it("removes secrets from imported files too", () => {
    expect(JSON.stringify(parseWorkflowFile(file()))).not.toMatch(
      /secret|credential/,
    );
  });

  it.each([
    ["not json", "isn't valid JSON"],
    ["null", "isn't a workflow file"],
    [file({ version: 2 }), "isn't a workflow file"],
    [file({ name: " " }), "needs a name"],
    [file({ nodes: undefined }), "needs a name"],
    [file({ nodes: [{ id: "a", type: "NOPE", position }] }), "node 1"],
    [file({ nodes: [...graph.nodes, graph.nodes[0]] }), "same id"],
    [file({ edges: [{ source: "a", target: "gone" }] }), "doesn't exist"],
    [file({ edges: [...graph.edges, graph.edges[0]] }), "same connection"],
    [
      file({ edges: [...graph.edges, { source: "c", target: "a" }] }),
      "can't contain a loop",
    ],
    [file({ name: "x".repeat(1024 * 1024) }), "1 MB"],
  ])("explains a bad file %#", (text, message) => {
    expect(() => parseWorkflowFile(text)).toThrow(message);
  });
});

it("gives every node a new id and keeps the connections", () => {
  const copy = withNewIds(graph);
  const oldIds = graph.nodes.map(({ id }) => id);
  const newIds = copy.nodes.map(({ id }) => id);

  expect(newIds.some((id) => oldIds.includes(id))).toBe(false);
  expect(copy.edges.map(({ source, target }) => [source, target])).toEqual([
    [newIds[0], newIds[1]],
    [newIds[1], newIds[2]],
  ]);
});

it("knows which workflows start without their owner", () => {
  const withTrigger = (type: "STRIPE_TRIGGER" | "MANUAL_TRIGGER") => ({
    nodes: [{ id: "a", type, position }],
    edges: [],
  });
  expect(startsByItself(withTrigger("STRIPE_TRIGGER"))).toBe(true);
  expect(startsByItself(withTrigger("MANUAL_TRIGGER"))).toBe(false);
});
