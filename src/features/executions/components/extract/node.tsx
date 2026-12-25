"use client";

import { useId } from "react";
import { useFormContext } from "react-hook-form";
import type z from "zod";
import { CredentialField } from "@/features/credentials/components/credential-field";
import { AI_PROVIDERS } from "../ai/providers";
import { createNode } from "../create-node";
import { type RowColumn, RowsField } from "../rows-field";
import { SelectField } from "../select-field";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";
import { extractSchema, FIELD_TYPES } from "./schema";

type ExtractSettings = z.infer<typeof extractSchema>;

const PROVIDER_OPTIONS = Object.entries(AI_PROVIDERS).map(
  ([value, { label }]) => ({ value, label }),
);
const EMPTY_FIELD = { name: "", type: "text", description: "" } as const;
const FIELD_COLUMNS: RowColumn[] = [
  { key: "name", label: "Field name", placeholder: "total" },
  {
    key: "type",
    label: "Field type",
    options: Object.entries(FIELD_TYPES).map(([value, label]) => ({
      value,
      label,
    })),
  },
  {
    key: "description",
    label: "Field description",
    placeholder: "What to look for",
  },
];

const ProviderFields = () => {
  const { watch, setValue } = useFormContext<ExtractSettings>();
  const provider = AI_PROVIDERS[watch("provider")];
  const modelListId = useId();

  return (
    <>
      <SelectField
        name="provider"
        label="AI provider"
        options={PROVIDER_OPTIONS}
        onChange={() => {
          setValue("credentialId", "");
          setValue("model", "");
        }}
      />
      <CredentialField type={provider.credentialType} />
      <TextField
        name="model"
        label="Model (optional)"
        placeholder={provider.defaultModel}
        list={modelListId}
        description={`Leave it empty to use ${provider.defaultModel}.`}
      />
      <datalist id={modelListId}>
        {provider.suggestedModels.map((model) => (
          <option key={model} value={model} />
        ))}
      </datalist>
    </>
  );
};

const ExtractDialog = ({
  data,
  ...props
}: NodeDialogProps<ExtractSettings>) => (
  <SettingsDialog
    {...props}
    title="Extract data"
    description="Reads a text with AI and saves the values you name. A value that isn't in the text is empty (null)."
    schema={extractSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      provider: data.provider ?? "OPENAI",
      credentialId: data.credentialId ?? "",
      model: data.model ?? "",
      text: data.text ?? "",
      fields: data.fields ?? [EMPTY_FIELD],
    }}
  >
    <VariableNameField
      example="invoice"
      property={data.fields?.[0]?.name || "total"}
    />
    <ProviderFields />
    <TextField
      name="text"
      label="Text"
      placeholder="{{webhook.body.message}}"
      multiline
    />
    <RowsField
      name="fields"
      label="Fields"
      itemLabel="field"
      columns={FIELD_COLUMNS}
      emptyRow={EMPTY_FIELD}
      minRows={1}
    />
  </SettingsDialog>
);

export const ExtractNode = createNode<ExtractSettings>({
  displayName: "ExtractNode",
  Dialog: ExtractDialog,
  describe: ({ fields }) =>
    fields ? fields.map(({ name }) => name).join(", ") : undefined,
});
