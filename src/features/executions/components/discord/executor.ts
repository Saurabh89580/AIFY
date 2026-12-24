import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { discordSchema } from "../../lib/schemas";

const MAX_MESSAGE_LENGTH = 2000;

export const discordExecutor: NodeExecutor = async ({ data, context }) => {
  const settings = parseNodeData(discordSchema, data);
  const content = renderTemplate(settings.content, context).slice(
    0,
    MAX_MESSAGE_LENGTH,
  );
  const username = settings.username
    ? renderTemplate(settings.username, context)
    : undefined;

  await request(settings.webhookUrl, {
    method: "POST",
    body: JSON.stringify({ content, username }),
  });

  return {
    output: { name: settings.variableName, value: { messageContent: content } },
  };
};
