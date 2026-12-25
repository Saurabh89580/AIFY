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
import { gitHubSchema } from "./schema";

type GitHubSettings = z.infer<typeof gitHubSchema>;

const GitHubDialog = ({ data, ...props }: NodeDialogProps<GitHubSettings>) => (
  <SettingsDialog
    {...props}
    title="GitHub issue"
    description="Opens an issue in a repository. The access token needs permission to write issues."
    schema={gitHubSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      credentialId: data.credentialId ?? "",
      repository: data.repository ?? "",
      title: data.title ?? "",
      body: data.body ?? "",
    }}
  >
    <VariableNameField example="myIssue" property="url" />
    <CredentialField type={CredentialType.GITHUB} />
    <TextField
      name="repository"
      label="Repository"
      placeholder="octocat/hello-world"
      description="The owner and the name, with a slash between them."
    />
    <TextField
      name="title"
      label="Title"
      placeholder="Bug report from {{googleForm.respondentEmail}}"
    />
    <TextField
      name="body"
      label="Description (optional)"
      placeholder="{{myOpenAi.text}}"
      description="You can use Markdown."
      multiline
    />
  </SettingsDialog>
);

export const GitHubNode = createNode<GitHubSettings>({
  displayName: "GitHubNode",
  Dialog: GitHubDialog,
  describe: ({ repository, title }) =>
    repository ? `${repository}: ${title}` : undefined,
});
