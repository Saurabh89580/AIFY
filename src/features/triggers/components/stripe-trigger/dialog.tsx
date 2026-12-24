"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useId } from "react";
import { CopyField } from "@/components/copy-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCredentialsByType } from "@/features/credentials/hooks/use-credentials";
import { CredentialType } from "@/generated/prisma";
import { getAppUrl } from "@/lib/app-url";
import { VariableList } from "../variable-list";

const VARIABLES = [
  {
    template: "{{stripe.eventType}}",
    description: "event type, e.g. payment_intent.succeeded",
  },
  {
    template: "{{stripe.amount}}",
    description: "amount in the smallest unit, e.g. cents",
  },
  { template: "{{stripe.currency}}", description: "currency" },
  { template: "{{stripe.customerId}}", description: "customer id" },
  { template: "{{json stripe.raw}}", description: "the whole object as JSON" },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credentialId?: string;
  onCredentialChange: (credentialId: string) => void;
}

export const StripeTriggerDialog = ({
  open,
  onOpenChange,
  credentialId,
  onCredentialChange,
}: Props) => {
  const { workflowId } = useParams<{ workflowId: string }>();
  const secretId = useId();
  const { data: credentials } = useCredentialsByType(
    CredentialType.STRIPE_WEBHOOK,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Stripe event</DialogTitle>
          <DialogDescription>
            Runs this workflow when Stripe sends an event to its webhook.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <CopyField
            label="Webhook URL"
            value={`${getAppUrl()}/api/webhooks/stripe?workflowId=${workflowId}`}
          />
          <div className="space-y-2">
            <Label htmlFor={secretId}>Signing secret</Label>
            <Select
              value={credentialId ?? ""}
              onValueChange={onCredentialChange}
            >
              <SelectTrigger
                id={secretId}
                className="w-full"
                disabled={!credentials?.length}
              >
                <SelectValue placeholder="Select a credential" />
              </SelectTrigger>
              <SelectContent>
                {credentials?.map((credential) => (
                  <SelectItem key={credential.id} value={credential.id}>
                    {credential.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Events are only accepted when Stripe signed them with this secret.
            </p>
          </div>
          <div className="space-y-2 rounded-lg bg-muted p-4">
            <h4 className="text-sm font-medium">Setup</h4>
            <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
              <li>
                In Stripe, open Developers → Webhooks and add an endpoint.
              </li>
              <li>Paste the webhook URL and choose the events to send.</li>
              <li>
                Copy the signing secret (whsec_...) into a new{" "}
                <Link
                  href="/credentials/new"
                  className="text-primary underline-offset-4 hover:underline"
                >
                  Stripe credential
                </Link>
                .
              </li>
              <li>Select that credential here, then save the workflow.</li>
            </ol>
          </div>
          <VariableList variables={VARIABLES} />
        </div>
      </DialogContent>
    </Dialog>
  );
};
