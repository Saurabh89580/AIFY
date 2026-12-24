import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";

import { parseStripeEvent } from "@/lib/webhooks/stripe-event";
import { isValidStripeSignature } from "@/lib/webhooks/stripe-signature";
import { parseWebhookBody } from "@/lib/webhooks/webhook-body";
import {
  createWebhookToken,
  isValidWebhookToken,
} from "@/lib/webhooks/webhook-token";

const secret = "whsec_test";
const payload = '{"id":"evt_1"}';
const now = 1_700_000_000_000;

const sign = (body: string, seconds: number, key = secret) => {
  const signature = createHmac("sha256", key)
    .update(`${seconds}.${body}`)
    .digest("hex");
  return `t=${seconds},v1=${signature}`;
};

describe("isValidStripeSignature", () => {
  const seconds = now / 1000;
  const verify = (header: string | null, body = payload) =>
    isValidStripeSignature({ payload: body, header, secret, now });

  it("accepts a request signed with the secret", () => {
    expect(verify(sign(payload, seconds))).toBe(true);
  });

  it("accepts any of several signatures, as during a secret rotation", () => {
    const [timestamp, valid] = sign(payload, seconds).split(",");
    expect(verify(`${timestamp},v1=${"0".repeat(64)},${valid}`)).toBe(true);
  });

  it("rejects a changed body, a wrong secret and an old request", () => {
    expect(verify(sign(payload, seconds), '{"id":"evt_2"}')).toBe(false);
    expect(verify(sign(payload, seconds, "whsec_other"))).toBe(false);
    expect(verify(sign(payload, seconds - 301))).toBe(false);
  });

  it("rejects missing and malformed headers", () => {
    for (const header of [null, "", "t=abc,v1=00", `t=${seconds}`, "v1=00"]) {
      expect(verify(header)).toBe(false);
    }
  });
});

describe("parseStripeEvent", () => {
  it("exposes the fields that workflows read", () => {
    const event = parseStripeEvent(
      JSON.stringify({
        id: "evt_1",
        type: "payment_intent.succeeded",
        created: 1,
        livemode: false,
        data: { object: { amount: 500, currency: "usd", customer: "cus_1" } },
      }),
    );
    expect(event).toMatchObject({
      eventId: "evt_1",
      eventType: "payment_intent.succeeded",
      amount: 500,
      currency: "usd",
      customerId: "cus_1",
    });
  });

  it("returns null for anything else", () => {
    expect(parseStripeEvent("not json")).toBeNull();
    expect(parseStripeEvent("{}")).toBeNull();
  });
});

describe("webhook tokens", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY = "test-key";
  });

  it("only opens the workflow and trigger it was made for", () => {
    const token = createWebhookToken("google-form", "workflow-1");
    expect(isValidWebhookToken("google-form", "workflow-1", token)).toBe(true);
    expect(isValidWebhookToken("google-form", "workflow-2", token)).toBe(false);
    expect(isValidWebhookToken("google-form", "workflow-1", null)).toBe(false);
    expect(isValidWebhookToken("google-form", "workflow-1", "short")).toBe(
      false,
    );
    expect(isValidWebhookToken("webhook", "workflow-1", token)).toBe(false);
  });
});

it("reads JSON and form bodies as objects, and anything else as text", () => {
  const form = "application/x-www-form-urlencoded; charset=utf-8";
  expect(parseWebhookBody('{"a":1}', "application/json")).toEqual({ a: 1 });
  expect(parseWebhookBody("a=1&b=x+y", form)).toEqual({ a: "1", b: "x y" });
  expect(parseWebhookBody("hello", "text/plain")).toBe("hello");
});
