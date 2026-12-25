"use client";

import type z from "zod";
import { CredentialField } from "@/features/credentials/components/credential-field";
import { CredentialType } from "@/generated/prisma";
import { createNode } from "../create-node";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";
import { DEFAULT_TITLE_PROPERTY, notionSchema } from "./schema";

type NotionSettings = z.infer<typeof notionSchema>;

const NotionDialog = ({ data, ...props }: NodeDialogProps<NotionSettings>) => (
  <SettingsDialog
    {...props}
    title="Notion page"
    description="Adds a page to a database. Connect your integration to the database in Notion first."
    schema={notionSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      credentialId: data.credentialId ?? "",
      databaseId: data.databaseId ?? "",
      titleProperty: data.titleProperty ?? DEFAULT_TITLE_PROPERTY,
      title: data.title ?? "",
      content: data.content ?? "",
    }}
  >
    <VariableNameField example="myPage" property="url" />
    <CredentialField type={CredentialType.NOTION} />
    <TextField
      name="databaseId"
      label="Database ID"
      placeholder="d9824bdc84454327be8b5b47500af6ce"
      description="The 32 letters and numbers in the database link, before ?v=."
    />
    <TextField
      name="titleProperty"
      label="Title property"
      placeholder={DEFAULT_TITLE_PROPERTY}
      description="The name of the database's title column."
    />
    <TextField
      name="title"
      label="Title"
      placeholder="Feedback from {{googleForm.respondentEmail}}"
    />
    <TextField
      name="content"
      label="Content (optional)"
      placeholder="{{myOpenAi.text}}"
      description="Each line becomes a paragraph."
      multiline
    />
  </SettingsDialog>
);

export const NotionNode = createNode<NotionSettings>({
  displayName: "NotionNode",
  Dialog: NotionDialog,
  describe: ({ title }) => title || undefined,
});
