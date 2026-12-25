import z from "zod";
import { variableNameSchema } from "../../lib/schemas";
import { AI_PROVIDERS, type AiProviderId } from "../ai/providers";

export const AGENT_TOOLS = {
  fetch_page: "Read web pages",
  run_code: "Run JavaScript in a sandbox",
  current_time: "Check the date and time",
} as const;
export type AgentTool = keyof typeof AGENT_TOOLS;

export const agentSchema = z.object({
  variableName: variableNameSchema,
  provider: z.enum(
    Object.keys(AI_PROVIDERS) as [AiProviderId, ...AiProviderId[]],
  ),
  credentialId: z.string().min(1, "Credential is required"),
  model: z.string().trim().optional(),
  goal: z.string().min(1, "Goal is required"),
  tools: z.array(
    z.enum(Object.keys(AGENT_TOOLS) as [AgentTool, ...AgentTool[]]),
  ),
  maxSteps: z.coerce
    .number<number | string>()
    .int()
    .min(1, "Allow at least 1 step")
    .max(10, "Allow at most 10 steps"),
});
export type AgentSettings = z.infer<typeof agentSchema>;
