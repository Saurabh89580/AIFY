import z from "zod";
import { variableNameSchema } from "../../lib/schemas";

export const codeSchema = z.object({
  variableName: variableNameSchema,
  code: z.string().min(1, "Write some code").max(20_000),
});
export type CodeSettings = z.infer<typeof codeSchema>;
