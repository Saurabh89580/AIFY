import { beforeEach, describe, expect, it, vi } from "vitest";
import { agentExecutor } from "@/features/executions/components/agent/executor";
import { runWorkflowExecutor } from "@/features/executions/components/run-workflow/executor";
import { switchExecutor } from "@/features/executions/components/switch/executor";
import { createCaseId } from "@/features/executions/components/switch/schema";
import type { NodeExecutorParams } from "@/features/executions/types";

const { findWorkflow, safeFetch } = vi.hoisted(() => ({
  findWorkflow: vi.fn(),
  safeFetch: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  default: {
    workflow: { findFirst: findWorkflow },
    credential: { findFirst: async () => ({ value: "key" }) },
  },
}));
vi.mock("@/lib/encryption", () => ({ decrypt: (value: string) => value }));
vi.mock("@/lib/safe-fetch", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/safe-fetch")>()),
  safeFetch,
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const params = (data: Record<string, unknown>): NodeExecutorParams => ({
  data,
  userId: "user-1",
  idempotencyKey: "run-1-node-1",
  context: { order: { status: "paid" }, list: ["a", "b"] },
});

describe("switch", () => {
  const cases = [
    { id: "case-1", value: "open" },
    { id: "case-4", value: "paid" },
  ];

  it("continues on the first case that matches, or on default", async () => {
    const value = "{{order.status}}";
    expect(await switchExecutor(params({ value, cases }))).toEqual({
      branch: "case-4",
    });
    expect(await switchExecutor(params({ value: "lost", cases }))).toEqual({
      branch: "default",
    });
  });

  it("never gives a new case the name of another one", () => {
    expect(createCaseId(cases)).toBe("case-5");
    expect(createCaseId([])).toBe("case-1");
  });
});

describe("run workflow", () => {
  const data = {
    variableName: "runs",
    workflowId: "other",
    mode: "each",
    input: "{{json list}}",
  };
  beforeEach(() => findWorkflow.mockResolvedValue({ nodes: [{ id: "t" }] }));

  it("prepares one run per item, of the user's own workflow", async () => {
    expect(await runWorkflowExecutor(params(data))).toEqual({
      runWorkflow: {
        workflowId: "other",
        variableName: "runs",
        inputs: ["a", "b"],
        isList: true,
      },
    });
    expect(findWorkflow.mock.calls[0][0].where).toEqual({
      id: "other",
      userId: "user-1",
    });
  });

  it("refuses loops, deep chains, nested lists and long lists", async () => {
    const run = (change: object, more: object = {}) =>
      runWorkflowExecutor({ ...params({ ...data, ...change }), ...more });
    await expect(run({}, { callers: ["other"] })).rejects.toThrow("itself");
    await expect(
      run({}, { callers: ["1", "2", "3", "4", "5"] }),
    ).rejects.toThrow("levels deep");
    await expect(run({}, { isListItem: true })).rejects.toThrow("another list");
    await expect(run({ input: "text" })).rejects.toThrow("isn't a list");
    const long = JSON.stringify(Array(51).fill(0));
    await expect(run({ input: long })).rejects.toThrow("limit is 50");
  });

  it("refuses a workflow that is gone or has nowhere to start", async () => {
    findWorkflow.mockResolvedValue(null);
    await expect(runWorkflowExecutor(params(data))).rejects.toThrow(
      "no longer exists",
    );
    findWorkflow.mockResolvedValue({ nodes: [] });
    await expect(runWorkflowExecutor(params(data))).rejects.toThrow(
      "manual trigger",
    );
  });
});

describe("AI agent", () => {
  const data = {
    variableName: "agent",
    provider: "ANTHROPIC",
    credentialId: "credential-1",
    goal: "Is the order {{order.status}}?",
    tools: ["fetch_page", "run_code"],
    maxSteps: 3,
  };
  const reply = (content: object[], stop_reason: string) =>
    Response.json({
      id: "msg_1",
      type: "message",
      role: "assistant",
      model: "test",
      content,
      stop_reason,
      usage: { input_tokens: 1, output_tokens: 1 },
    });
  const toolUse = (name: string, input: object) =>
    reply([{ type: "tool_use", id: `call-${name}`, name, input }], "tool_use");

  it("uses its tools until it has an answer", async () => {
    safeFetch.mockResolvedValue({
      contentType: "text/html",
      text: "<script>bad()</script><h1>Price</h1><p>21</p>",
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        toolUse("fetch_page", { url: "https://example.com" }),
      )
      .mockResolvedValueOnce(toolUse("run_code", { code: "return 21 * 2" }))
      .mockResolvedValueOnce(reply([{ type: "text", text: "42" }], "end_turn"));
    vi.stubGlobal("fetch", fetchMock);

    expect(await agentExecutor(params(data))).toEqual({
      output: {
        name: "agent",
        value: {
          text: "42",
          steps: [
            {
              tool: "fetch_page",
              input: { url: "https://example.com" },
              output: "Price 21",
            },
            {
              tool: "run_code",
              input: { code: "return 21 * 2" },
              output: '{"result":42,"logs":[]}',
            },
          ],
        },
      },
    });
    const bodies = fetchMock.mock.calls.map(([, init]) => String(init.body));
    expect(bodies[0]).toContain("Is the order paid?");
    expect(bodies[0]).not.toContain("current_time");
    expect(bodies).toHaveLength(3);
  });

  it("goes on when a tool fails", async () => {
    safeFetch.mockRejectedValue(new Error("Not reachable"));
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        toolUse("fetch_page", { url: "https://example.com" }),
      )
      .mockResolvedValueOnce(
        reply([{ type: "text", text: "No idea" }], "end_turn"),
      );
    vi.stubGlobal("fetch", fetchMock);
    const { output } = await agentExecutor(params(data));
    expect(output?.value).toMatchObject({ text: "No idea" });
    expect(String(fetchMock.mock.calls[1][1].body)).toContain("Not reachable");
  });
});
