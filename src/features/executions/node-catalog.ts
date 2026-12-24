import {
  GitBranchIcon,
  GlobeIcon,
  type LucideIcon,
  MousePointerIcon,
  PlusIcon,
} from "lucide-react";
import { NodeType } from "@/generated/prisma";

export interface NodeInfo {
  label: string;
  description: string;
  icon: LucideIcon | string;
}

export const NODE_CATALOG: Record<NodeType, NodeInfo> = {
  [NodeType.INITIAL]: {
    label: "Empty workflow",
    description: "Placeholder for the first node.",
    icon: PlusIcon,
  },
  [NodeType.MANUAL_TRIGGER]: {
    label: "Manual trigger",
    description: "Runs when you click Execute. Good for getting started.",
    icon: MousePointerIcon,
  },
  [NodeType.GOOGLE_FORM_TRIGGER]: {
    label: "Google Form",
    description: "Runs when a Google Form is submitted.",
    icon: "/logos/googleform.svg",
  },
  [NodeType.STRIPE_TRIGGER]: {
    label: "Stripe event",
    description: "Runs when Stripe sends an event, such as a payment.",
    icon: "/logos/stripe.svg",
  },
  [NodeType.HTTP_REQUEST]: {
    label: "HTTP request",
    description: "Calls any URL and keeps the response.",
    icon: GlobeIcon,
  },
  [NodeType.CONDITION]: {
    label: "If",
    description: "Continues on the true or the false path.",
    icon: GitBranchIcon,
  },
  [NodeType.GEMINI]: {
    label: "Gemini",
    description: "Generates text with a Gemini model.",
    icon: "/logos/gemini.svg",
  },
  [NodeType.OPENAI]: {
    label: "OpenAI",
    description: "Generates text with an OpenAI model.",
    icon: "/logos/openai.svg",
  },
  [NodeType.ANTHROPIC]: {
    label: "Anthropic",
    description: "Generates text with an Anthropic model.",
    icon: "/logos/anthropic.svg",
  },
  [NodeType.DISCORD]: {
    label: "Discord",
    description: "Sends a message to a Discord channel.",
    icon: "/logos/discord.svg",
  },
  [NodeType.SLACK]: {
    label: "Slack",
    description: "Sends a message to a Slack channel.",
    icon: "/logos/slack.svg",
  },
};

export const TRIGGER_TYPES: NodeType[] = [
  NodeType.MANUAL_TRIGGER,
  NodeType.GOOGLE_FORM_TRIGGER,
  NodeType.STRIPE_TRIGGER,
];

export const ACTION_TYPES: NodeType[] = [
  NodeType.CONDITION,
  NodeType.HTTP_REQUEST,
  NodeType.GEMINI,
  NodeType.OPENAI,
  NodeType.ANTHROPIC,
  NodeType.DISCORD,
  NodeType.SLACK,
];
