import { NodeType } from "@/generated/prisma";
import { createAiExecutor } from "../components/ai/executor";
import { conditionExecutor } from "../components/condition/executor";
import { discordExecutor } from "../components/discord/executor";
import { httpRequestExecutor } from "../components/http-request/executor";
import { slackExecutor } from "../components/slack/executor";
import type { NodeExecutor } from "../types";

/** Trigger data is already in the context when the run starts. */
const passThrough: NodeExecutor = async () => ({});

export const executorRegistry: Record<NodeType, NodeExecutor> = {
  [NodeType.INITIAL]: passThrough,
  [NodeType.MANUAL_TRIGGER]: passThrough,
  [NodeType.GOOGLE_FORM_TRIGGER]: passThrough,
  [NodeType.STRIPE_TRIGGER]: passThrough,
  [NodeType.HTTP_REQUEST]: httpRequestExecutor,
  [NodeType.CONDITION]: conditionExecutor,
  [NodeType.OPENAI]: createAiExecutor("OPENAI"),
  [NodeType.ANTHROPIC]: createAiExecutor("ANTHROPIC"),
  [NodeType.GEMINI]: createAiExecutor("GEMINI"),
  [NodeType.DISCORD]: discordExecutor,
  [NodeType.SLACK]: slackExecutor,
};
