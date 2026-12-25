import z from "zod";
import { variableNameSchema } from "../../lib/schemas";
import { checkUniqueNames } from "../../lib/unique-names";
import { AI_PROVIDERS, type AiProviderId } from "../ai/providers";

export const FIELD_TYPES = {
  text: "Text",
  number: "Number",
  boolean: "Yes or no",
  list: "List",
} as const;
export type FieldType = keyof typeof FIELD_TYPES;

/** Anthropic refuses a schema with more values than this that can be null. */
const MAX_FIELDS = 16;

const fieldSchema = z.object({
  // The AI providers accept fewer characters than variable names allow.
  name: z
    .string()
    .trim()
    .min(1, "Field name is required")
    .max(64, "Use at most 64 characters")
    .regex(
      /^[A-Za-z][A-Za-z0-9_]*$/,
      "Start with a letter, then use only letters, numbers and underscores",
    ),
  type: z.enum(Object.keys(FIELD_TYPES) as [FieldType, ...FieldType[]]),
  description: z.string().trim().optional(),
});
export type ExtractField = z.infer<typeof fieldSchema>;

export const extractSchema = z.object({
  variableName: variableNameSchema,
  provider: z.enum(
    Object.keys(AI_PROVIDERS) as [AiProviderId, ...AiProviderId[]],
  ),
  credentialId: z.string().min(1, "Credential is required"),
  model: z.string().trim().optional(),
  text: z.string().min(1, "Text is required"),
  fields: z
    .array(fieldSchema)
    .min(1, "Add at least one field")
    .max(MAX_FIELDS, `Use at most ${MAX_FIELDS} fields`)
    .superRefine(checkUniqueNames),
});
