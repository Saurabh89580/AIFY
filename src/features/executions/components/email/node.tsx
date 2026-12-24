"use client";

import type z from "zod";
import { CredentialField } from "@/features/credentials/components/credential-field";
import { CredentialType } from "@/generated/prisma";
import { emailSchema } from "../../lib/schemas";
import { createNode } from "../create-node";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";

type EmailSettings = z.infer<typeof emailSchema>;

const EmailDialog = ({ data, ...props }: NodeDialogProps<EmailSettings>) => (
  <SettingsDialog
    {...props}
    title="Email"
    description="Sends a plain text email with your Resend account."
    schema={emailSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      credentialId: data.credentialId ?? "",
      from: data.from ?? "",
      to: data.to ?? "",
      subject: data.subject ?? "",
      body: data.body ?? "",
    }}
  >
    <VariableNameField example="myEmail" property="id" />
    <CredentialField type={CredentialType.RESEND} />
    <TextField
      name="from"
      label="From"
      placeholder="AIFY <hello@example.com>"
      description="An address on a domain that you verified in Resend."
    />
    <TextField
      name="to"
      label="To"
      placeholder="{{googleForm.respondentEmail}}"
      description="Separate several addresses with commas."
    />
    <TextField
      name="subject"
      label="Subject"
      placeholder="Order {{order.total}} received"
    />
    <TextField
      name="body"
      label="Message"
      placeholder="Thanks for your order!"
      multiline
    />
  </SettingsDialog>
);

export const EmailNode = createNode<EmailSettings>({
  displayName: "EmailNode",
  Dialog: EmailDialog,
  describe: ({ to, subject }) => (to ? `${to}: ${subject}` : undefined),
});
