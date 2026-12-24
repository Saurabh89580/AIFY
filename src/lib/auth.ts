import { checkout, polar, portal } from "@polar-sh/better-auth";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import prisma from "./db";
import { isBillingEnabled, polarClient } from "./polar";

const getSocialProvider = (clientId?: string, clientSecret?: string) =>
  clientId && clientSecret ? { clientId, clientSecret } : undefined;

const socialProviders = {
  github: getSocialProvider(
    process.env.GITHUB_CLIENT_ID,
    process.env.GITHUB_CLIENT_SECRET,
  ),
  google: getSocialProvider(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
  ),
};

/** Sign-in buttons are only shown for providers that are set up. */
export const enabledSocialProviders = {
  github: Boolean(socialProviders.github),
  google: Boolean(socialProviders.google),
};

const billingPlugin = () =>
  polar({
    client: polarClient,
    createCustomerOnSignUp: true,
    use: [
      checkout({
        products: [
          { productId: "39ec6dea-f8f5-4238-8f39-ad6f92a523ea", slug: "pro" },
        ],
        successUrl: process.env.POLAR_SUCCESS_URL,
        authenticatedUsersOnly: true,
      }),
      portal(),
    ],
  });

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, autoSignIn: true },
  socialProviders,
  plugins: isBillingEnabled ? [billingPlugin()] : [],
});
