import z from "zod";
import { headersSchema } from "../components/http-request/schema";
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

export const httpRequestSchema = z
  .object({
    variableName: variableNameSchema,
    endpoint: z.string().min(1, "Endpoint is required"),
    method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
    body: z.string().optional(),
    headers: headersSchema.optional(),
    /** Sent as a Bearer token. */
    credentialId: z.string().optional(),
  })
  .superRefine(({ headers = [], credentialId }, ctx) => {
    const index = headers.findIndex(
      ({ name }) => name.toLowerCase() === "authorization",
    );
    if (credentialId && index !== -1) {
      ctx.addIssue({
        code: "custom",
        path: ["headers", index, "name"],
        message: "The credential already sets this header",
      });
    }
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

export const telegramSchema = z.object({
  variableName: variableNameSchema,
  credentialId: z.string().min(1, "Credential is required"),
  chatId: z.string().trim().min(1, "Chat ID is required"),
  content: z.string().min(1, "Message is required"),
});

export const emailSchema = z.object({
  variableName: variableNameSchema,
  credentialId: z.string().min(1, "Credential is required"),
  from: z.string().trim().min(1, "Sender is required"),
  to: z.string().trim().min(1, "Recipient is required"),
  subject: z.string().trim().min(1, "Subject is required"),
  body: z.string().min(1, "Message is required"),
});

export const setFieldsSchema = z
  .object({
    variableName: variableNameSchema,
    fields: z
      .array(z.object({ name: variableNameSchema, value: z.string() }))
      .min(1, "Add at least one field"),
  })
  .superRefine(({ fields }, ctx) => {
    const seen = new Set<string>();
    fields.forEach(({ name }, index) => {
      if (seen.has(name)) {
        ctx.addIssue({
          code: "custom",
          path: ["fields", index, "name"],
          message: "This name is already used",
        });
      }
      seen.add(name);
    });
  });

export const WAIT_UNITS = {
  minutes: 60_000,
  hours: 3_600_000,
  days: 86_400_000,
} as const;
export type WaitUnit = keyof typeof WAIT_UNITS;

const MAX_WAIT_MS = 7 * WAIT_UNITS.days;

export const waitSchema = z
  .object({
    amount: z.coerce.number<number | string>().int().min(1, "Wait at least 1"),
    unit: z.enum(Object.keys(WAIT_UNITS) as [WaitUnit, ...WaitUnit[]]),
  })
  .refine(({ amount, unit }) => amount * WAIT_UNITS[unit] <= MAX_WAIT_MS, {
    path: ["amount"],
    message: "Wait at most 7 days",
  });
