import {
  BotIcon,
  CalendarClockIcon,
  CodeIcon,
  GitBranchIcon,
  GithubIcon,
  GlobeIcon,
  type LucideIcon,
  MailIcon,
  MousePointerIcon,
  NotebookTextIcon,
  PencilLineIcon,
  PlusIcon,
  RouteIcon,
  RssIcon,
  ScanTextIcon,
  SendIcon,
  TimerIcon,
  WebhookIcon,
  WorkflowIcon,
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
  [NodeType.WEBHOOK_TRIGGER]: {
    label: "Webhook",
    description: "Runs when any app sends a request to its URL.",
    icon: WebhookIcon,
  },
  [NodeType.SCHEDULE_TRIGGER]: {
    label: "Schedule",
    description: "Runs every 15 minutes, hour, day or week.",
    icon: CalendarClockIcon,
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
  [NodeType.SWITCH]: {
    label: "Switch",
    description: "Continues on the path that matches a value.",
    icon: RouteIcon,
  },
  [NodeType.CODE]: {
    label: "Code",
    description: "Runs your JavaScript in a sandbox.",
    icon: CodeIcon,
  },
  [NodeType.RUN_WORKFLOW]: {
    label: "Run workflow",
    description: "Runs another workflow, once or for every item in a list.",
    icon: WorkflowIcon,
  },
  [NodeType.AI_AGENT]: {
    label: "AI agent",
    description: "Works towards a goal and picks its own tools.",
    icon: BotIcon,
  },
  [NodeType.EXTRACT]: {
    label: "Extract data",
    description: "Turns free text into the fields you name, with AI.",
    icon: ScanTextIcon,
  },
  [NodeType.GITHUB]: {
    label: "GitHub issue",
    description: "Opens an issue in a repository.",
    icon: GithubIcon,
  },
  [NodeType.NOTION]: {
    label: "Notion page",
    description: "Adds a page to a Notion database.",
    icon: NotebookTextIcon,
  },
  [NodeType.RSS]: {
    label: "RSS feed",
    description: "Reads the latest entries of a feed.",
    icon: RssIcon,
  },
  [NodeType.WAIT]: {
    label: "Wait",
    description: "Pauses the run for minutes, hours or days.",
    icon: TimerIcon,
  },
  [NodeType.SET_FIELDS]: {
    label: "Set fields",
    description: "Builds a new object from earlier values.",
    icon: PencilLineIcon,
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
  [NodeType.TELEGRAM]: {
    label: "Telegram",
    description: "Sends a message from a Telegram bot.",
    icon: SendIcon,
  },
  [NodeType.EMAIL]: {
    label: "Email",
    description: "Sends an email with Resend.",
    icon: MailIcon,
  },
};

export const TRIGGER_TYPES: NodeType[] = [
  NodeType.MANUAL_TRIGGER,
  NodeType.SCHEDULE_TRIGGER,
  NodeType.WEBHOOK_TRIGGER,
  NodeType.GOOGLE_FORM_TRIGGER,
  NodeType.STRIPE_TRIGGER,
];

/** Sections of the node picker. */
export const NODE_GROUPS: { title: string; types: NodeType[] }[] = [
  { title: "Triggers", types: TRIGGER_TYPES },
  {
    title: "Flow",
    types: [
      NodeType.CONDITION,
      NodeType.SWITCH,
      NodeType.WAIT,
      NodeType.RUN_WORKFLOW,
    ],
  },
  {
    title: "Data",
    types: [
      NodeType.HTTP_REQUEST,
      NodeType.SET_FIELDS,
      NodeType.CODE,
      NodeType.RSS,
    ],
  },
  {
    title: "AI",
    types: [
      NodeType.AI_AGENT,
      NodeType.EXTRACT,
      NodeType.GEMINI,
      NodeType.OPENAI,
      NodeType.ANTHROPIC,
    ],
  },
  {
    title: "Apps",
    types: [
      NodeType.EMAIL,
      NodeType.SLACK,
      NodeType.DISCORD,
      NodeType.TELEGRAM,
      NodeType.GITHUB,
      NodeType.NOTION,
    ],
  },
];
