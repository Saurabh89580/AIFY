import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, generateText, type LanguageModel } from "ai";
import { NonRetriableError } from "inngest";
import { getCredentialSecret } from "@/features/credentials/server/get-credential-secret";
import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { aiNodeSchema } from "../../lib/schemas";
import { AI_PROVIDERS, type AiProviderId } from "./providers";

const createModel: Record<
  AiProviderId,
  (apiKey: string, model: string) => LanguageModel
> = {
  OPENAI: (apiKey, model) => createOpenAI({ apiKey })(model),
  ANTHROPIC: (apiKey, model) => createAnthropic({ apiKey })(model),
  GEMINI: (apiKey, model) => createGoogleGenerativeAI({ apiKey })(model),
};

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
        model: createModel[providerId](
          apiKey,
          settings.model || provider.defaultModel,
        ),
        system: settings.systemPrompt
          ? renderTemplate(settings.systemPrompt, context)
          : "You are a helpful assistant.",
        prompt: renderTemplate(settings.userPrompt, context),
        // Inngest already retries the whole node.
        maxRetries: 0,
      });
      return { output: { name: settings.variableName, value: { text } } };
    } catch (error) {
      if (APICallError.isInstance(error) && !error.isRetryable) {
        throw new NonRetriableError(`${provider.label}: ${error.message}`, {
          cause: error,
        });
      }
      throw error;
    }
  };
