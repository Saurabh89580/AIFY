import { NonRetriableError } from "inngest";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { extractExecutor } from "@/features/executions/components/extract/executor";

const findCredential = vi.hoisted(() => vi.fn());
vi.mock("@/lib/db", () => ({
  default: { credential: { findFirst: findCredential } },
}));
vi.mock("@/lib/encryption", () => ({ decrypt: (value: string) => value }));

beforeEach(() => findCredential.mockResolvedValue({ value: "key" }));
afterEach(() => vi.unstubAllGlobals());

const data = {
  variableName: "invoice",
  provider: "ANTHROPIC",
  credentialId: "credential-1",
  model: "",
  text: "Mail: {{mail}}",
  fields: [
    { name: "customer", type: "text", description: "Who pays" },
    { name: "total", type: "number" },
    { name: "paid", type: "boolean", description: "" },
    { name: "products", type: "list" },
  ],
};

const run = (settings: Record<string, unknown> = data) =>
  extractExecutor({
    data: settings,
    userId: "user-1",
    idempotencyKey: "run-1",
    context: { mail: "Ada owes 250" },
  });

const stubResponse = (body: unknown, status = 200) => {
  const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
    Response.json(body, { status }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};

const anthropicReply = (object: unknown) => ({
  id: "msg_1",
  type: "message",
  role: "assistant",
  model: "test",
  content: [{ type: "text", text: JSON.stringify(object) }],
  stop_reason: "end_turn",
  usage: { input_tokens: 1, output_tokens: 1 },
});

it("returns exactly the requested fields, with null for missing values", async () => {
  const value = { customer: "Ada", total: 250, paid: null, products: null };
  const fetchMock = stubResponse(anthropicReply({ ...value, extra: "x" }));

  expect(await run()).toEqual({ output: { name: "invoice", value } });
  const body = String(fetchMock.mock.calls[0][1].body);
  expect(body).toContain("Mail: Ada owes 250");
  expect(body).toContain("Who pays");
  expect(findCredential.mock.calls[0][0].where).toEqual({
    id: "credential-1",
    userId: "user-1",
    type: "ANTHROPIC",
  });
});

it("sends OpenAI a strict schema that requires every field", async () => {
  const fetchMock = stubResponse({ error: { message: "bad key" } }, 401);
  await expect(run({ ...data, provider: "OPENAI" })).rejects.toThrow(
    NonRetriableError,
  );
  const { format } = JSON.parse(String(fetchMock.mock.calls[0][1].body)).text;
  expect(format.strict).toBe(true);
  expect(format.schema.required).toEqual([
    "customer",
    "total",
    "paid",
    "products",
  ]);
  expect(format.schema.additionalProperties).toBe(false);
});

it("fails when the answer doesn't match the fields", async () => {
  stubResponse(anthropicReply({ customer: "Ada", total: "a lot" }));
  await expect(run()).rejects.toThrow("No object generated");
});

it("refuses missing, repeated and unsafe field names", async () => {
  const text = { type: "text" };
  for (const fields of [
    [],
    [
      { name: "a", ...text },
      { name: "a", ...text },
    ],
    [{ name: "__proto__", ...text }],
  ]) {
    await expect(run({ ...data, fields })).rejects.toThrow(NonRetriableError);
  }
});
