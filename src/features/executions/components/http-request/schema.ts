import z from "zod";
import { checkUniqueNames } from "../../lib/unique-names";

/** Set by the HTTP client itself. Changing them breaks the request. */
const RESERVED_HEADERS = new Set([
  "connection",
  "content-length",
  "expect",
  "host",
  "keep-alive",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

export const headersSchema = z
  .array(
    z.object({
      name: z
        .string()
        .trim()
        .min(1, "Header name is required")
        .regex(
          /^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/,
          "Use only letters, numbers and dashes",
        )
        .refine(
          (name) => !RESERVED_HEADERS.has(name.toLowerCase()),
          "This header is set for you",
        ),
      value: z.string().regex(/^[^\r\n]*$/, "Use a single line"),
    }),
  )
  .superRefine(checkUniqueNames);
