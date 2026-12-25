"use client";

import { useFormContext } from "react-hook-form";
import type z from "zod";
import { CredentialField } from "@/features/credentials/components/credential-field";
import { CredentialType } from "@/generated/prisma";
import { httpRequestSchema } from "../../lib/schemas";
import { createNode } from "../create-node";
import { type RowColumn, RowsField } from "../rows-field";
import { SelectField } from "../select-field";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";

type HttpRequestSettings = z.infer<typeof httpRequestSchema>;

const METHOD_OPTIONS = httpRequestSchema.shape.method.options.map((method) => ({
  value: method,
  label: method,
}));
const EMPTY_HEADER = { name: "", value: "" };
const HEADER_COLUMNS: RowColumn[] = [
  { key: "name", label: "Header name", placeholder: "X-Request-Source" },
  { key: "value", label: "Header value", placeholder: "{{webhook.body.id}}" },
];

const BodyField = () => {
  const method = useFormContext<HttpRequestSettings>().watch("method");
  if (method === "GET" || method === "DELETE") return null;
  return (
    <TextField
      name="body"
      label="Request body"
      placeholder={'{ "name": {{json googleForm.responses}} }'}
      description="JSON. Use {{variables}} for simple values or {{json variable}} for text and objects."
      multiline
    />
  );
};

const HttpRequestDialog = ({
  data,
  ...props
}: NodeDialogProps<HttpRequestSettings>) => (
  <SettingsDialog
    {...props}
    title="HTTP request"
    description="Calls a web address and saves the response."
    schema={httpRequestSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      endpoint: data.endpoint ?? "",
      method: data.method ?? "GET",
      body: data.body ?? "",
      headers: data.headers ?? [],
      credentialId: data.credentialId ?? "",
    }}
  >
    <VariableNameField example="myApiCall" property="httpResponse.data" />
    <SelectField name="method" label="Method" options={METHOD_OPTIONS} />
    <TextField
      name="endpoint"
      label="Endpoint URL"
      placeholder="https://api.example.com/users/{{user.httpResponse.data.id}}"
      description="A fixed URL, or one with {{variables}}."
    />
    <CredentialField type={CredentialType.HTTP_BEARER} optional />
    <RowsField
      name="headers"
      label="Headers (optional)"
      itemLabel="header"
      columns={HEADER_COLUMNS}
      emptyRow={EMPTY_HEADER}
      description="Header values are saved with the workflow. Keep tokens in a credential instead."
    />
    <BodyField />
  </SettingsDialog>
);

export const HttpRequestNode = createNode<HttpRequestSettings>({
  displayName: "HttpRequestNode",
  Dialog: HttpRequestDialog,
  describe: ({ method, endpoint }) =>
    endpoint ? `${method ?? "GET"} ${endpoint}` : undefined,
});
