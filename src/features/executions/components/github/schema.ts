import z from "zod";
import { variableNameSchema } from "../../lib/schemas";

export const gitHubSchema = z.object({
  variableName: variableNameSchema,
  credentialId: z.string().min(1, "Credential is required"),
  repository: z.string().trim().min(1, "Repository is required"),
  title: z.string().trim().min(1, "Title is required"),
  body: z.string().optional(),
});
