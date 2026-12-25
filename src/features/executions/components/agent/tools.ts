import { type ToolSet, tool } from "ai";
import z from "zod";
import { runInSandbox } from "@/features/executions/lib/sandbox";
import { safeFetch } from "@/lib/safe-fetch";
import type { AgentTool } from "./schema";

const MAX_PAGE_LENGTH = 20_000;

const htmlToText = (html: string) =>
  html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** The model reads a failure as a result, and can then try something else. */
const orError = async (run: () => Promise<unknown>) => {
  try {
    return await run();
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) };
  }
};

const ALL_TOOLS = {
  fetch_page: tool({
    description: "Reads the text of a public web page or API.",
    inputSchema: z.object({ url: z.url() }),
    execute: ({ url }) =>
      orError(async () => {
        const { text, contentType } = await safeFetch(url);
        const content = contentType.includes("html") ? htmlToText(text) : text;
        return content.slice(0, MAX_PAGE_LENGTH);
      }),
  }),
  run_code: tool({
    description:
      "Runs JavaScript for calculations and data work. Return the result with a return statement. There is no network access.",
    inputSchema: z.object({ code: z.string() }),
    execute: ({ code }) => orError(() => runInSandbox(code, null)),
  }),
  current_time: tool({
    description: "The current date and time in UTC.",
    inputSchema: z.object({}),
    execute: async () => new Date().toISOString(),
  }),
} satisfies Record<AgentTool, unknown>;

export const createAgentTools = (names: AgentTool[]): ToolSet =>
  Object.fromEntries(names.map((name) => [name, ALL_TOOLS[name]]));
