import z from "zod";

export const DEFAULT_CASE = "default";
export const MAX_CASES = 8;

export const switchSchema = z.object({
  value: z.string().min(1, "Enter a value to check"),
  cases: z
    .array(
      z.object({
        /** Name of the output, which connections refer to. */
        id: z.string().min(1),
        value: z.string().min(1, "Enter a value"),
      }),
    )
    .min(1, "Add at least one case")
    .max(MAX_CASES),
});
export type SwitchSettings = z.infer<typeof switchSchema>;

/** A name that no case has, so that old connections never move to a new case. */
export const createCaseId = (cases: { id: string }[]) => {
  const numbers = cases.map(({ id }) => Number(id.split("-")[1]) || 0);
  return `case-${Math.max(0, ...numbers) + 1}`;
};
