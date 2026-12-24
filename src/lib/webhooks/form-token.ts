import { createHmac, timingSafeEqual } from "node:crypto";

const getKey = () => {
  const key = process.env.ENCRYPTION_KEY;
  if (!key) throw new Error("ENCRYPTION_KEY is not set");
  return key;
};

/**
 * Google Forms can't sign its requests, so the webhook URL carries a token that
 * only the workflow's owner is shown. It is derived, so nothing is stored.
 */
export const createFormToken = (workflowId: string) =>
  createHmac("sha256", getKey())
    .update(`google-form:${workflowId}`)
    .digest("base64url");

export const isValidFormToken = (workflowId: string, token: string | null) => {
  if (!token) return false;
  const expected = Buffer.from(createFormToken(workflowId));
  const received = Buffer.from(token);
  return (
    expected.length === received.length && timingSafeEqual(expected, received)
  );
};
