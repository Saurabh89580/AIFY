import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { slackSchema } from "../../lib/schemas";

export const slackExecutor: NodeExecutor = async ({ data, context }) => {
  const settings = parseNodeData(slackSchema, data);
  const text = renderTemplate(settings.content, context);

  await request(settings.webhookUrl, {
    method: "POST",
    // "content" is there for workflows built in Slack that read that variable.
    body: JSON.stringify({ text, content: text }),
  });

  return {
    output: { name: settings.variableName, value: { messageContent: text } },
  };
};
