import { CredentialType } from "@/generated/prisma";

export interface AiProvider {
  label: string;
  logo: string;
  credentialType: CredentialType;
  defaultModel: string;
  /** Offered in the dialog. Any other model id can be typed in. */
  suggestedModels: string[];
  exampleVariable: string;
}

export const AI_PROVIDERS = {
  OPENAI: {
    label: "OpenAI",
    logo: "/logos/openai.svg",
    credentialType: CredentialType.OPENAI,
    defaultModel: "gpt-6-luna",
    suggestedModels: ["gpt-6-luna", "gpt-6.2-sol", "gpt-6.3-astra"],
    exampleVariable: "myOpenAi",
  },
  ANTHROPIC: {
    label: "Anthropic",
    logo: "/logos/anthropic.svg",
    credentialType: CredentialType.ANTHROPIC,
    defaultModel: "claude-sonnet-5-6",
    suggestedModels: [
      "claude-haiku-5-5",
      "claude-sonnet-5-6",
      "claude-opus-5-6",
    ],
    exampleVariable: "myAnthropic",
  },
  GEMINI: {
    label: "Gemini",
    logo: "/logos/gemini.svg",
    credentialType: CredentialType.GEMINI,
    defaultModel: "gemini-flash-latest",
    suggestedModels: ["gemini-flash-latest", "gemini-3.8-flash"],
    exampleVariable: "myGemini",
  },
} as const satisfies Record<string, AiProvider>;

export type AiProviderId = keyof typeof AI_PROVIDERS;
