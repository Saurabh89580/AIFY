"use client";

import Link from "next/link";
import { NodeIcon } from "@/components/node-icon";
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { CredentialType } from "@/generated/prisma";
import { CREDENTIAL_CATALOG } from "../credential-catalog";
import { useCredentialsByType } from "../hooks/use-credentials";

/** Picks a saved credential for the `credentialId` field of the form around it. */
export const CredentialField = ({ type }: { type: CredentialType }) => {
  const { label, icon } = CREDENTIAL_CATALOG[type];
  const { data: credentials, isLoading } = useCredentialsByType(type);

  return (
    <FormField
      name="credentialId"
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label} credential</FormLabel>
          <Select
            onValueChange={field.onChange}
            value={field.value}
            disabled={isLoading || !credentials?.length}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a credential" />
            </SelectTrigger>
            <SelectContent>
              {credentials?.map((credential) => (
                <SelectItem key={credential.id} value={credential.id}>
                  <NodeIcon icon={icon} className="size-4" />
                  {credential.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {!isLoading && !credentials?.length && (
            <FormDescription>
              No {label} credential yet.{" "}
              <Link
                href="/credentials/new"
                className="text-primary underline-offset-4 hover:underline"
              >
                Add one
              </Link>
              , after saving this workflow.
            </FormDescription>
          )}
          <FormMessage />
        </FormItem>
      )}
    />
  );
};
