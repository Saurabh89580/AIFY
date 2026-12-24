import { NonRetriableError } from "inngest";
import { afterEach, expect, it, vi } from "vitest";
import { createAiExecutor } from "@/features/executions/components/ai/executor";

const findCredential = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({
  default: { credential: { findFirst: findCredential } },
}));
vi.mock("@/lib/encryption", () => ({
  decrypt: (value: string) => value.replace("encrypted-", ""),
}));

afterEach(() => vi.unstubAllGlobals());

const run = () =>
  createAiExecutor("ANTHROPIC")({
    userId: "user-1",
    idempotencyKey: "run-1",
    context: { order: { total: 250 } },
    data: {
      variableName: "note",
      credentialId: "credential-1",
      userPrompt: "Total: {{order.total}}",
    },
  });

const stubResponse = (status: number, body: unknown) => {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json(body, { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

it("sends the filled-in prompt with the user's key and returns the text", async () => {
  findCredential.mockResolvedValue({ value: "encrypted-key" });
  const fetchMock = stubResponse(200, {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "test",
    content: [
      { type: "thinking", thinking: "hmm", signature: "x" },
      { type: "text", text: "Thank you!" },
    ],
    stop_reason: "end_turn",
    usage: { input_tokens: 1, output_tokens: 1 },
  });

  expect(await run()).toEqual({
    output: { name: "note", value: { text: "Thank you!" } },
  });
  const [, init] = fetchMock.mock.calls[0];
  expect(new Headers(init.headers).get("x-api-key")).toBe("key");
  expect(String(init.body)).toContain("Total: 250");
  expect(findCredential.mock.calls[0][0].where.userId).toBe("user-1");
});

it("doesn't retry a rejected key or a deleted credential", async () => {
  findCredential.mockResolvedValue({ value: "encrypted-key" });
  stubResponse(401, {
    type: "error",
    error: { type: "authentication_error", message: "invalid x-api-key" },
  });
  await expect(run()).rejects.toThrow(NonRetriableError);

  findCredential.mockResolvedValue(null);
  await expect(run()).rejects.toThrow("no longer exists");
});
