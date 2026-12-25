import z from "zod";
import { variableNameSchema } from "../../lib/schemas";

export const RUN_MODES = {
  once: "Once",
  each: "Once for every item in a list",
} as const;
type RunMode = keyof typeof RUN_MODES;

export const runWorkflowSchema = z.object({
  variableName: variableNameSchema,
  workflowId: z.string().min(1, "Choose a workflow"),
  mode: z.enum(Object.keys(RUN_MODES) as [RunMode, ...RunMode[]]),
  input: z.string(),
});
export type RunWorkflowSettings = z.infer<typeof runWorkflowSchema>;
