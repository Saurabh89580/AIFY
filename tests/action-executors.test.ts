import { NonRetriableError } from "inngest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { emailExecutor } from "@/features/executions/components/email/executor";
import { setFieldsExecutor } from "@/features/executions/components/set-fields/executor";
import { telegramExecutor } from "@/features/executions/components/telegram/executor";
import { waitExecutor } from "@/features/executions/components/wait/executor";
import type { NodeExecutor } from "@/features/executions/types";

const { findCredential, safeFetch } = vi.hoisted(() => ({
  findCredential: vi.fn(),
  safeFetch: vi.fn(),
}));
vi.mock("@/lib/db", () => ({
  default: { credential: { findFirst: findCredential } },
}));
vi.mock("@/lib/encryption", () => ({ decrypt: (value: string) => value }));
vi.mock("@/lib/safe-fetch", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/safe-fetch")>()),
  safeFetch,
}));

beforeEach(() => vi.resetAllMocks());

const run = (executor: NodeExecutor, data: Record<string, unknown>) =>
  executor({
    data,
    userId: "user-1",
    idempotencyKey: "run-1-node-1",
    context: { order: { total: 250, email: "ada@example.com" } },
  });

describe("wait", () => {
  it("pauses the run for the chosen time", async () => {
    expect(await run(waitExecutor, { amount: 2, unit: "hours" })).toEqual({
      sleepMs: 7_200_000,
    });
  });

  it("refuses more than 7 days, and less than 1", async () => {
    for (const data of [
      { amount: 8, unit: "days" },
      { amount: 0, unit: "minutes" },
    ]) {
      await expect(run(waitExecutor, data)).rejects.toThrow(NonRetriableError);
    }
  });
});

describe("set fields", () => {
  it("builds an object from templates", async () => {
    const data = {
      variableName: "summary",
      fields: [
        { name: "total", value: "{{order.total}} USD" },
        { name: "source", value: "shop" },
      ],
    };
    expect(await run(setFieldsExecutor, data)).toEqual({
      output: {
        name: "summary",
        value: { total: "250 USD", source: "shop" },
      },
    });
  });

  it("refuses a name that is used twice", async () => {
    const field = { name: "total", value: "1" };
    const data = { variableName: "summary", fields: [field, field] };
    await expect(run(setFieldsExecutor, data)).rejects.toThrow("fields.1.name");
  });
});

describe("email", () => {
  const data = {
    variableName: "mail",
    credentialId: "credential-1",
    from: "AIFY <hello@example.com>",
    to: "{{order.email}}, team@example.com",
    subject: "Order {{order.total}}",
    body: "Thanks!",
  };

  it("sends one email per run, however often the node is tried", async () => {
    findCredential.mockResolvedValue({ value: "re_key" });
    safeFetch.mockResolvedValue({ text: '{"id":"email-1"}' });

    const to = ["ada@example.com", "team@example.com"];
    expect(await run(emailExecutor, data)).toEqual({
      output: { name: "mail", value: { id: "email-1", to } },
    });
    const [url, { headers, body }] = safeFetch.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(headers).toEqual({
      Authorization: "Bearer re_key",
      "Idempotency-Key": "run-1-node-1",
    });
    expect(JSON.parse(body)).toEqual({
      from: "AIFY <hello@example.com>",
      to,
      subject: "Order 250",
      text: "Thanks!",
    });
    expect(findCredential.mock.calls[0][0].where).toEqual({
      id: "credential-1",
      userId: "user-1",
      type: "RESEND",
    });
  });

  it("fails without a recipient", async () => {
    await expect(
      run(emailExecutor, { ...data, to: "{{order.missing}}" }),
    ).rejects.toThrow("0");
    expect(safeFetch).not.toHaveBeenCalled();
  });
});

describe("telegram", () => {
  const data = {
    variableName: "chat",
    credentialId: "credential-1",
    chatId: "42",
    content: "Total: {{order.total}}",
  };

  it("sends the message with the bot's token", async () => {
    findCredential.mockResolvedValue({ value: "123:abc-DEF_4" });
    expect(await run(telegramExecutor, data)).toEqual({
      output: { name: "chat", value: { messageContent: "Total: 250" } },
    });
    const [url, { body }] = safeFetch.mock.calls[0];
    expect(url).toBe("https://api.telegram.org/bot123:abc-DEF_4/sendMessage");
    expect(JSON.parse(body)).toEqual({ chat_id: "42", text: "Total: 250" });
  });

  it("never puts something else than a token in the URL", async () => {
    findCredential.mockResolvedValue({ value: "../evil" });
    await expect(run(telegramExecutor, data)).rejects.toThrow("bot token");
    expect(safeFetch).not.toHaveBeenCalled();
  });
});
