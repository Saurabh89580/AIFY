import { createHmac, timingSafeEqual } from "node:crypto";

const TOLERANCE_SECONDS = 5 * 60;

interface VerifyOptions {
  /** The request body exactly as it was received. */
  payload: string;
  /** The Stripe-Signature header: "t=<timestamp>,v1=<signature>,...". */
  header: string | null;
  secret: string;
  now?: number;
}

/** https://docs.stripe.com/webhooks#verify-manually */
export const isValidStripeSignature = ({
  payload,
  header,
  secret,
  now = Date.now(),
}: VerifyOptions) => {
  if (!header) return false;

  const parts = header.split(",").map((part) => part.trim().split("=", 2));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  if (!timestamp || !/^\d+$/.test(timestamp)) return false;

  // Old signatures are refused so that a captured request can't be replayed.
  if (Math.abs(now / 1000 - Number(timestamp)) > TOLERANCE_SECONDS) {
    return false;
  }

  const expected = createHmac("sha256", secret)
    .update(`${timestamp}.${payload}`)
    .digest();
  return parts.some(([key, value]) => {
    if (key !== "v1" || !value) return false;
    const received = Buffer.from(value, "hex");
    return (
      received.length === expected.length && timingSafeEqual(received, expected)
    );
  });
};
