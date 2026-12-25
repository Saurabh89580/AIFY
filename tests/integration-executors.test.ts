import { NonRetriableError } from "inngest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { gitHubExecutor } from "@/features/executions/components/github/executor";
import { httpRequestExecutor } from "@/features/executions/components/http-request/executor";
import {
  toParagraphs,
  toRichText,
} from "@/features/executions/components/notion/blocks";
import { notionExecutor } from "@/features/executions/components/notion/executor";
import { rssExecutor } from "@/features/executions/components/rss/executor";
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

beforeEach(() => {
  vi.resetAllMocks();
  findCredential.mockResolvedValue({ value: "secret-token" });
});

const run = (executor: NodeExecutor, data: Record<string, unknown>) =>
  executor({
    data,
    userId: "user-1",
    idempotencyKey: "run-1-node-1",
    context: {
      order: { id: 7, repo: "acme/shop", bad: "a\r\nX-Evil: 1" },
    },
  });

const failure = async (result: Promise<unknown>) => {
  const error = await result.then(
    () => null,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(NonRetriableError);
  return (error as Error).message;
};

describe("GitHub issue", () => {
  const data = {
    variableName: "issue",
    credentialId: "credential-1",
    repository: "{{order.repo}}",
    title: "Order {{order.id}}",
    body: "Broken",
  };

  it("opens an issue", async () => {
    safeFetch.mockResolvedValue({
      text: '{"number":3,"html_url":"https://github.com/acme/shop/issues/3","title":"Order 7","id":99}',
    });
    expect(await run(gitHubExecutor, data)).toEqual({
      output: {
        name: "issue",
        value: {
          number: 3,
          url: "https://github.com/acme/shop/issues/3",
          title: "Order 7",
        },
      },
    });
    const [url, { method, headers, body }] = safeFetch.mock.calls[0];
    expect(url).toBe("https://api.github.com/repos/acme/shop/issues");
    expect(method).toBe("POST");
    expect(headers).toMatchObject({
      Authorization: "Bearer secret-token",
      Accept: "application/vnd.github+json",
    });
    expect(JSON.parse(body)).toEqual({ title: "Order 7", body: "Broken" });
    expect(findCredential.mock.calls[0][0].where).toEqual({
      id: "credential-1",
      userId: "user-1",
      type: "GITHUB",
    });
  });

  it("refuses anything but owner/name", async () => {
    for (const repository of [
      "acme",
      "acme/..",
      "acme/shop/../../user",
      "acme/shop?x=1",
      "https://github.com/acme/shop",
      "{{order.missing}}/shop",
    ]) {
      await failure(run(gitHubExecutor, { ...data, repository }));
    }
    expect(safeFetch).not.toHaveBeenCalled();
  });

  it("doesn't repeat a malformed token in the error", async () => {
    findCredential.mockResolvedValue({ value: "abc\ndef" });
    const message = await failure(run(gitHubExecutor, data));
    expect(message).not.toContain("abc");
    expect(safeFetch).not.toHaveBeenCalled();
  });
});

describe("Notion page", () => {
  const databaseId = "d9824bdc84454327be8b5b47500af6ce";
  const data = {
    variableName: "page",
    credentialId: "credential-1",
    databaseId,
    title: "Order {{order.id}}",
    content: "One\n\nTwo",
  };

  it("adds a page to the database's data source", async () => {
    safeFetch
      .mockResolvedValueOnce({ text: '{"data_sources":[{"id":"source-1"}]}' })
      .mockResolvedValueOnce({
        text: '{"id":"page-1","url":"https://notion.so/page-1","object":"page"}',
      });
    expect(await run(notionExecutor, data)).toEqual({
      output: {
        name: "page",
        value: { id: "page-1", url: "https://notion.so/page-1" },
      },
    });

    expect(safeFetch.mock.calls[0][0]).toBe(
      `https://api.notion.com/v1/databases/${databaseId}`,
    );
    const [url, { headers, body }] = safeFetch.mock.calls[1];
    expect(url).toBe("https://api.notion.com/v1/pages");
    expect(headers).toEqual({
      Authorization: "Bearer secret-token",
      "Notion-Version": "2026-03-11",
    });
    const sent = JSON.parse(body);
    expect(sent.parent).toEqual({
      type: "data_source_id",
      data_source_id: "source-1",
    });
    expect(sent.properties.Name.title[0].text.content).toBe("Order 7");
    expect(sent.children).toHaveLength(2);
  });

  it("refuses an id that could change the URL", async () => {
    for (const id of ["../users", `${databaseId}/x`, "{{order.id}}"]) {
      await failure(run(notionExecutor, { ...data, databaseId: id }));
    }
    expect(safeFetch).not.toHaveBeenCalled();
  });

  it("stays within Notion's limits without losing text", () => {
    const lines = Array.from({ length: 250 }, (_, index) => `Line ${index}`);
    const blocks = toParagraphs(lines.join("\n"));
    expect(blocks).toHaveLength(100);
    expect(
      blocks
        .map((block) =>
          block.paragraph.rich_text.map(({ text }) => text.content).join(""),
        )
        .join("\n"),
    ).toBe(lines.join("\n"));

    const emoji = "\u{1F600}".repeat(2500);
    const parts = toRichText(emoji).map(({ text }) => text.content);
    expect(parts.every((part) => part.length <= 2000)).toBe(true);
    expect(parts.join("")).toBe(emoji);
    expect(toParagraphs("")).toEqual([]);
  });
});

describe("RSS feed", () => {
  const data = { variableName: "news", url: "https://example.com/feed" };

  it("returns 10 entries unless told otherwise", async () => {
    const items = "<item><title>A</title></item>".repeat(12);
    safeFetch.mockResolvedValue({
      text: `<rss><channel><title>News</title>${items}</channel></rss>`,
    });
    const count = async (settings: Record<string, unknown>) => {
      const result = await run(rssExecutor, settings);
      return (result as { output: { value: { items: unknown[] } } }).output
        .value.items.length;
    };
    expect(await count(data)).toBe(10);
    expect(await count({ ...data, limit: "3" })).toBe(3);
    await failure(run(rssExecutor, { ...data, limit: 51 }));
  });

  it("doesn't retry a page that isn't a feed", async () => {
    safeFetch.mockResolvedValue({ text: "<html><p>Hi</p></html>" });
    expect(await failure(run(rssExecutor, data))).toContain("isn't an RSS");
  });
});

describe("HTTP request", () => {
  const data = {
    variableName: "call",
    endpoint: "https://api.example.com/{{order.id}}",
    method: "POST",
    body: '{"id": {{order.id}}}',
  };
  const response = {
    status: 200,
    statusText: "OK",
    contentType: "application/json",
    text: '{"ok":true}',
  };

  it("still runs nodes saved without headers", async () => {
    safeFetch.mockResolvedValue(response);
    expect(await run(httpRequestExecutor, data)).toEqual({
      output: {
        name: "call",
        value: {
          httpResponse: { status: 200, statusText: "OK", data: { ok: true } },
        },
      },
    });
    expect(safeFetch).toHaveBeenCalledWith("https://api.example.com/7", {
      method: "POST",
      body: '{"id": 7 }',
      headers: {},
    });
    expect(findCredential).not.toHaveBeenCalled();
  });

  it("sends custom headers and the token, and keeps them out of the output", async () => {
    safeFetch.mockResolvedValue(response);
    const result = await run(httpRequestExecutor, {
      ...data,
      credentialId: "credential-1",
      headers: [
        { name: "X-Order", value: "order-{{order.id}}" },
        { name: "content-type", value: "application/vnd.api+json" },
      ],
    });
    expect(safeFetch.mock.calls[0][1].headers).toEqual({
      "X-Order": "order-7",
      "Content-Type": "application/vnd.api+json",
      Authorization: "Bearer secret-token",
    });
    expect(findCredential.mock.calls[0][0].where.type).toBe("HTTP_BEARER");
    expect(JSON.stringify(result)).not.toMatch(/order-7|secret-token/);
  });

  it("refuses unsafe or conflicting headers", async () => {
    const withHeaders = (...headers: { name: string; value: string }[]) =>
      failure(run(httpRequestExecutor, { ...data, headers }));

    await withHeaders({ name: "Bad Name", value: "x" });
    await withHeaders({ name: "Host", value: "internal" });
    await withHeaders({ name: "X-A", value: "a\r\nX-B: b" });
    await withHeaders({ name: "X-A", value: "1" }, { name: "x-a", value: "2" });
    const message = await withHeaders({ name: "X-A", value: "{{order.bad}}" });
    expect(message).toContain("X-A");
    expect(message).not.toContain("Evil");
    await failure(
      run(httpRequestExecutor, {
        ...data,
        credentialId: "credential-1",
        headers: [{ name: "authorization", value: "Basic x" }],
      }),
    );
    expect(safeFetch).not.toHaveBeenCalled();
  });
});
