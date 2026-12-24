import { NonRetriableError } from "inngest";
import { getCredentialSecret } from "@/features/credentials/server/get-credential-secret";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { telegramSchema } from "../../lib/schemas";

const MAX_LENGTH = 4096;

export const telegramExecutor: NodeExecutor = async ({
  data,
  userId,
  context,
}) => {
  const settings = parseNodeData(telegramSchema, data);
  const token = await getCredentialSecret({
    id: settings.credentialId,
    userId,
    type: CredentialType.TELEGRAM,
  });
  // The token becomes part of the URL.
  if (!/^\d+:[\w-]+$/.test(token)) {
    throw new NonRetriableError(
      "The Telegram credential isn't a bot token. Copy it again from @BotFather",
    );
  }

  const messageContent = renderTemplate(settings.content, context).slice(
    0,
    MAX_LENGTH,
  );
  await request(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    body: JSON.stringify({
      chat_id: renderTemplate(settings.chatId, context),
      text: messageContent,
    }),
  });

  return { output: { name: settings.variableName, value: { messageContent } } };
};
