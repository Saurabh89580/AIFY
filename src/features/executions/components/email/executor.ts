import { NonRetriableError } from "inngest";
import { getCredentialSecret } from "@/features/credentials/server/get-credential-secret";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { emailSchema } from "../../lib/schemas";

const MAX_RECIPIENTS = 50;

export const emailExecutor: NodeExecutor = async ({
  data,
  userId,
  context,
  idempotencyKey,
}) => {
  const settings = parseNodeData(emailSchema, data);
  const to = renderTemplate(settings.to, context)
    .split(",")
    .map((address) => address.trim())
    .filter(Boolean);
  if (to.length === 0 || to.length > MAX_RECIPIENTS) {
    throw new NonRetriableError(
      `An email needs 1 to ${MAX_RECIPIENTS} recipients, but this one has ${to.length}`,
    );
  }
  const apiKey = await getCredentialSecret({
    id: settings.credentialId,
    userId,
    type: CredentialType.RESEND,
  });

  const { text } = await request("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      // Resend then sends one email, even when this node is retried.
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      from: settings.from,
      to,
      subject: renderTemplate(settings.subject, context),
      text: renderTemplate(settings.body, context),
    }),
  });

  const { id } = JSON.parse(text) as { id: string };
  return { output: { name: settings.variableName, value: { id, to } } };
};
