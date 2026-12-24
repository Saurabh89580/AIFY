import z from "zod";

const stripeEventSchema = z.object({
  id: z.string(),
  type: z.string(),
  created: z.number(),
  livemode: z.boolean(),
  data: z.object({ object: z.record(z.string(), z.unknown()) }),
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** The `stripe` variable that workflow nodes can read. */
export const parseStripeEvent = (payload: string) => {
  const result = stripeEventSchema.safeParse(parseJson(payload));
  if (!result.success) return null;

  const { id, type, created, livemode, data } = result.data;
  const object = data.object;
  return {
    eventId: id,
    eventType: type,
    timestamp: created,
    livemode,
    /** In the currency's smallest unit, e.g. cents. */
    amount: object.amount ?? object.amount_total ?? object.amount_due ?? null,
    currency: object.currency ?? null,
    customerId: object.customer ?? null,
    raw: object,
  };
};
