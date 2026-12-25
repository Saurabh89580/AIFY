import { generateText } from "ai";
import { getCredentialSecret } from "@/features/credentials/server/get-credential-secret";
import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { aiNodeSchema } from "../../lib/schemas";
import { createLanguageModel, toNodeError } from "./model";
import { AI_PROVIDERS, type AiProviderId } from "./providers";

export const createAiExecutor =
  (providerId: AiProviderId): NodeExecutor =>
  async ({ data, userId, context }) => {
    const provider = AI_PROVIDERS[providerId];
    const settings = parseNodeData(aiNodeSchema, data);

    const apiKey = await getCredentialSecret({
      id: settings.credentialId,
      userId,
      type: provider.credentialType,
    });

    try {
      const { text } = await generateText({
        model: createLanguageModel(providerId, apiKey, settings.model),
        system: settings.systemPrompt
          ? renderTemplate(settings.systemPrompt, context)
          : "You are a helpful assistant.",
        prompt: renderTemplate(settings.userPrompt, context),
        // Inngest already retries the whole node.
        maxRetries: 0,
      });
      return { output: { name: settings.variableName, value: { text } } };
    } catch (error) {
      throw toNodeError(error, provider.label);
    }
  };
