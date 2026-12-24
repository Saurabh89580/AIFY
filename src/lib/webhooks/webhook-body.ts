/** Inngest's free plan accepts events of up to 256 KB. */
export const MAX_WEBHOOK_BYTES = 200 * 1024;

/** Reads a request body as an object where possible, otherwise as text. */
export const parseWebhookBody = (text: string, contentType: string | null) => {
  if (contentType?.includes("application/x-www-form-urlencoded")) {
    return Object.fromEntries(new URLSearchParams(text));
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
};
