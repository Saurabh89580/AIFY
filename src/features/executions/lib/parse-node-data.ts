import { NonRetriableError } from "inngest";
import type z from "zod";

/** Node settings are stored as free-form JSON, so check them before a run. */
export const parseNodeData = <T extends z.ZodType>(
  schema: T,
  data: unknown,
): z.infer<T> => {
  const result = schema.safeParse(data);
  if (result.success) return result.data;

  const missing = [
    ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
  ];
  throw new NonRetriableError(
    `This node isn't fully configured. Check: ${missing.join(", ")}`,
  );
};
