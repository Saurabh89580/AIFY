import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseFeed } from "../../lib/feed";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { rssSchema } from "./schema";

export const rssExecutor: NodeExecutor = async ({ data, context }) => {
  const { variableName, url, limit } = parseNodeData(rssSchema, data);
  const { text } = await request(renderTemplate(url, context).trim(), {
    headers: {
      Accept:
        "application/rss+xml, application/atom+xml, application/xml;q=0.9, */*;q=0.8",
      "User-Agent": "AIFY",
    },
  });

  const feed = parseFeed(text, limit);
  if (!feed) {
    throw new NonRetriableError(
      "This page isn't an RSS or Atom feed. Check the feed URL",
    );
  }
  return { output: { name: variableName, value: feed } };
};
