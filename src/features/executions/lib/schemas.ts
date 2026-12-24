import z from "zod";
import {
  CONDITION_OPERATORS,
  type ConditionOperator,
} from "../engine/condition";

export const variableNameSchema = z
  .string()
  .min(1, "Variable name is required")
  .regex(
    /^[A-Za-z_$][A-Za-z0-9_$]*$/,
    "Start with a letter or underscore, then use only letters, numbers and underscores",
  );

export const aiNodeSchema = z.object({
  variableName: variableNameSchema,
  credentialId: z.string().min(1, "Credential is required"),
  model: z.string().trim().optional(),
  systemPrompt: z.string().optional(),
  userPrompt: z.string().min(1, "User prompt is required"),
});

export const httpRequestSchema = z.object({
  variableName: variableNameSchema,
  endpoint: z.string().min(1, "Endpoint is required"),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
  body: z.string().optional(),
});

export const discordSchema = z.object({
  variableName: variableNameSchema,
  username: z.string().optional(),
  content: z
    .string()
    .min(1, "Content is required")
    .max(2000, "Content must be at most 2000 characters"),
  webhookUrl: z.string().min(1, "Webhook URL is required"),
});

export const slackSchema = z.object({
  variableName: variableNameSchema,
  content: z.string().min(1, "Content is required"),
  webhookUrl: z.string().min(1, "Webhook URL is required"),
});

export const conditionSchema = z.object({
  left: z.string().min(1, "Enter a value to check"),
  operator: z.enum(
    Object.keys(CONDITION_OPERATORS) as [
      ConditionOperator,
      ...ConditionOperator[],
    ],
  ),
  right: z.string().optional(),
});
