import type z from "zod";

/** Refinement for a list of rows: marks each row that repeats a name. */
export const checkUniqueNames = (
  rows: { name: string }[],
  ctx: z.RefinementCtx,
) => {
  const seen = new Set<string>();
  rows.forEach(({ name }, index) => {
    if (seen.has(name.toLowerCase())) {
      ctx.addIssue({
        code: "custom",
        path: [index, "name"],
        message: "This name is already used",
      });
    }
    seen.add(name.toLowerCase());
  });
};
