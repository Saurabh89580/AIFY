import type { NodeTypes } from "@xyflow/react";
import { InitialNode } from "@/components/initial-node";
import { AgentNode } from "@/features/executions/components/agent/node";
import {
  AnthropicNode,
  GeminiNode,
  OpenAiNode,
} from "@/features/executions/components/ai/node";
import { CodeNode } from "@/features/executions/components/code/node";
import { ConditionNode } from "@/features/executions/components/condition/node";
import { DiscordNode } from "@/features/executions/components/discord/node";
import { EmailNode } from "@/features/executions/components/email/node";
import { ExtractNode } from "@/features/executions/components/extract/node";
import { GitHubNode } from "@/features/executions/components/github/node";
import { HttpRequestNode } from "@/features/executions/components/http-request/node";
import { NotionNode } from "@/features/executions/components/notion/node";
import { RssNode } from "@/features/executions/components/rss/node";
import { RunWorkflowNode } from "@/features/executions/components/run-workflow/node";
import { SetFieldsNode } from "@/features/executions/components/set-fields/node";
import { SlackNode } from "@/features/executions/components/slack/node";
import { SwitchNode } from "@/features/executions/components/switch/node";
import { TelegramNode } from "@/features/executions/components/telegram/node";
import { WaitNode } from "@/features/executions/components/wait/node";
import { GoogleFormTriggerNode } from "@/features/triggers/components/google-form-trigger/node";
import { ManualTriggerNode } from "@/features/triggers/components/manual-trigger/node";
import { ScheduleTriggerNode } from "@/features/triggers/components/schedule-trigger/node";
import { StripeTriggerNode } from "@/features/triggers/components/stripe-trigger/node";
import { WebhookTriggerNode } from "@/features/triggers/components/webhook-trigger/node";
import { NodeType } from "@/generated/prisma";

export const nodeComponents = {
  [NodeType.INITIAL]: InitialNode,
  [NodeType.MANUAL_TRIGGER]: ManualTriggerNode,
  [NodeType.GOOGLE_FORM_TRIGGER]: GoogleFormTriggerNode,
  [NodeType.STRIPE_TRIGGER]: StripeTriggerNode,
  [NodeType.WEBHOOK_TRIGGER]: WebhookTriggerNode,
  [NodeType.SCHEDULE_TRIGGER]: ScheduleTriggerNode,
  [NodeType.HTTP_REQUEST]: HttpRequestNode,
  [NodeType.CONDITION]: ConditionNode,
  [NodeType.GEMINI]: GeminiNode,
  [NodeType.OPENAI]: OpenAiNode,
  [NodeType.ANTHROPIC]: AnthropicNode,
  [NodeType.DISCORD]: DiscordNode,
  [NodeType.SLACK]: SlackNode,
  [NodeType.TELEGRAM]: TelegramNode,
  [NodeType.EMAIL]: EmailNode,
  [NodeType.SET_FIELDS]: SetFieldsNode,
  [NodeType.WAIT]: WaitNode,
  [NodeType.SWITCH]: SwitchNode,
  [NodeType.CODE]: CodeNode,
  [NodeType.RUN_WORKFLOW]: RunWorkflowNode,
  [NodeType.AI_AGENT]: AgentNode,
  [NodeType.EXTRACT]: ExtractNode,
  [NodeType.GITHUB]: GitHubNode,
  [NodeType.NOTION]: NotionNode,
  [NodeType.RSS]: RssNode,
} as const satisfies NodeTypes;
