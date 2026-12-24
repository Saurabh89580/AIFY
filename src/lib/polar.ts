import { createPolarCore } from "@polar-sh/sdk/2026-10";

/** Billing is optional: without a token the app runs with it turned off. */
export const isBillingEnabled = Boolean(process.env.POLAR_ACCESS_TOKEN);

export const polarClient = createPolarCore({
  accessToken: process.env.POLAR_ACCESS_TOKEN ?? "",
  environment: "sandbox",
});
