import type { LucideIcon } from "lucide-react";
import {
  GithubIcon,
  KeyRoundIcon,
  MailIcon,
  NotebookTextIcon,
  SendIcon,
} from "lucide-react";
import { CredentialType } from "@/generated/prisma";

interface CredentialInfo {
  label: string;
  icon: LucideIcon | string;
  secretLabel: string;
  placeholder: string;
}

export const CREDENTIAL_CATALOG: Record<CredentialType, CredentialInfo> = {
  [CredentialType.OPENAI]: {
    label: "OpenAI",
    icon: "/logos/openai.svg",
    secretLabel: "API key",
    placeholder: "sk-...",
  },
  [CredentialType.ANTHROPIC]: {
    label: "Anthropic",
    icon: "/logos/anthropic.svg",
    secretLabel: "API key",
    placeholder: "sk-ant-...",
  },
  [CredentialType.GEMINI]: {
    label: "Gemini",
    icon: "/logos/gemini.svg",
    secretLabel: "API key",
    placeholder: "Your Gemini API key",
  },
  [CredentialType.STRIPE_WEBHOOK]: {
    label: "Stripe webhook",
    icon: "/logos/stripe.svg",
    secretLabel: "Signing secret",
    placeholder: "whsec_...",
  },
  [CredentialType.RESEND]: {
    label: "Resend",
    icon: MailIcon,
    secretLabel: "API key",
    placeholder: "re_...",
  },
  [CredentialType.TELEGRAM]: {
    label: "Telegram bot",
    icon: SendIcon,
    secretLabel: "Bot token",
    placeholder: "123456789:ABC...",
  },
  [CredentialType.GITHUB]: {
    label: "GitHub",
    icon: GithubIcon,
    secretLabel: "Access token",
    placeholder: "github_pat_...",
  },
  [CredentialType.NOTION]: {
    label: "Notion",
    icon: NotebookTextIcon,
    secretLabel: "Integration secret",
    placeholder: "ntn_...",
  },
  [CredentialType.HTTP_BEARER]: {
    label: "Bearer token",
    icon: KeyRoundIcon,
    secretLabel: "Token",
    placeholder: "Sent as Authorization: Bearer ...",
  },
};
