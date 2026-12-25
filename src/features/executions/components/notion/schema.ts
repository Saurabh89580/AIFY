import z from "zod";
import { variableNameSchema } from "../../lib/schemas";

export const DEFAULT_TITLE_PROPERTY = "Name";

export const notionSchema = z.object({
  variableName: variableNameSchema,
  credentialId: z.string().min(1, "Credential is required"),
  databaseId: z.string().trim().min(1, "Database ID is required"),
  titleProperty: z
    .string()
    .trim()
    .min(1, "Title property is required")
    .default(DEFAULT_TITLE_PROPERTY),
  title: z.string().trim().min(1, "Title is required"),
  content: z.string().optional(),
});
