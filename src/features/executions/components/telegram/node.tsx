"use client";

import type z from "zod";
import { CredentialField } from "@/features/credentials/components/credential-field";
import { CredentialType } from "@/generated/prisma";
import { telegramSchema } from "../../lib/schemas";
import { createNode } from "../create-node";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";

type TelegramSettings = z.infer<typeof telegramSchema>;

const TelegramDialog = ({
  data,
  ...props
}: NodeDialogProps<TelegramSettings>) => (
  <SettingsDialog
    {...props}
    title="Telegram"
    description="Sends a message from your bot. Create one with @BotFather, then send it a message so that it may reply."
    schema={telegramSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      credentialId: data.credentialId ?? "",
      chatId: data.chatId ?? "",
      content: data.content ?? "",
    }}
  >
    <VariableNameField example="myTelegram" property="messageContent" />
    <CredentialField type={CredentialType.TELEGRAM} />
    <TextField
      name="chatId"
      label="Chat ID"
      placeholder="123456789"
      description="The number of a chat, or @name for a public channel."
    />
    <TextField
      name="content"
      label="Message"
      placeholder="New order: {{order.total}}"
      description="Cut off after 4096 characters, Telegram's limit."
      multiline
    />
  </SettingsDialog>
);

export const TelegramNode = createNode<TelegramSettings>({
  displayName: "TelegramNode",
  Dialog: TelegramDialog,
  describe: ({ content }) => content || undefined,
});
