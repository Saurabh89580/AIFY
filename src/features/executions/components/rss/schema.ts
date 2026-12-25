import z from "zod";
import { variableNameSchema } from "../../lib/schemas";

export const MAX_FEED_ITEMS = 50;
export const DEFAULT_FEED_ITEMS = 10;

export const rssSchema = z.object({
  variableName: variableNameSchema,
  url: z.string().trim().min(1, "Feed URL is required"),
  limit: z.coerce
    .number<number | string>()
    .int("Use a whole number")
    .min(1, "Read at least 1 entry")
    .max(MAX_FEED_ITEMS, `Read at most ${MAX_FEED_ITEMS} entries`)
    .default(DEFAULT_FEED_ITEMS),
});
