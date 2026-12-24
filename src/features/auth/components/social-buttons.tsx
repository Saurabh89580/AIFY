"use client";

import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const PROVIDERS = [
  { id: "github", label: "GitHub", logo: "/logos/github.svg" },
  { id: "google", label: "Google", logo: "/logos/google.svg" },
] as const;

export type SocialProviders = Record<(typeof PROVIDERS)[number]["id"], boolean>;

interface SocialButtonsProps {
  providers: SocialProviders;
  disabled?: boolean;
}

export const SocialButtons = ({ providers, disabled }: SocialButtonsProps) => {
  const enabled = PROVIDERS.filter(({ id }) => providers[id]);
  if (enabled.length === 0) return null;

  const signIn = (provider: (typeof PROVIDERS)[number]["id"]) =>
    authClient.signIn.social(
      { provider, callbackURL: "/workflows" },
      {
        onError: ({ error }) => {
          toast.error(error.message || "Something went wrong");
        },
      },
    );

  return (
    <div className="flex flex-col gap-4">
      {enabled.map(({ id, label, logo }) => (
        <Button
          key={id}
          type="button"
          variant="outline"
          className="w-full"
          disabled={disabled}
          onClick={() => signIn(id)}
        >
          <Image
            src={logo}
            alt=""
            width={20}
            height={20}
            className={id === "github" ? "dark:invert" : undefined}
          />
          Continue with {label}
        </Button>
      ))}
    </div>
  );
};
