import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, type LanguageModel } from "ai";
import { NonRetriableError } from "inngest";
import { AI_PROVIDERS, type AiProviderId } from "./providers";

const createModel: Record<
  AiProviderId,
  (apiKey: string, model: string) => LanguageModel
> = {
  OPENAI: (apiKey, model) => createOpenAI({ apiKey })(model),
  ANTHROPIC: (apiKey, model) => createAnthropic({ apiKey })(model),
  GEMINI: (apiKey, model) => createGoogleGenerativeAI({ apiKey })(model),
};

/** The chosen model, or the provider's default when none was chosen. */
export const createLanguageModel = (
  providerId: AiProviderId,
  apiKey: string,
  model?: string,
) =>
  createModel[providerId](
    apiKey,
    model || AI_PROVIDERS[providerId].defaultModel,
  );

/** Marks failures that would happen again, such as a rejected key. */
export const toNodeError = (error: unknown, label: string) =>
  APICallError.isInstance(error) && !error.isRetryable
    ? new NonRetriableError(`${label}: ${error.message}`, { cause: error })
    : error;
