import { createHmac, timingSafeEqual } from "node:crypto";

const getKey = () => {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) throw new Error("ENCRYPTION_KEY is not set");
  return key;
};

export const TOKEN_SOURCES = ["google-form", "webhook"] as const;
export type TokenSource = (typeof TOKEN_SOURCES)[number];

/**
 * These senders can't sign their requests, so the webhook URL carries a token
 * that only the workflow's owner is shown. It is derived, so nothing is stored.
 */
export const createWebhookToken = (source: TokenSource, workflowId: string) =>
  createHmac("sha256", getKey())
    .update(`${source}:${workflowId}`)
    .digest("base64url");

export const isValidWebhookToken = (
  source: TokenSource,
  workflowId: string,
  token: string | null,
) => {
  if (!token) return false;
  const expected = Buffer.from(createWebhookToken(source, workflowId));
  const received = Buffer.from(token);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
};
