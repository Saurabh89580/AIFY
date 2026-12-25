"use client";

import type z from "zod";
import { setFieldsSchema } from "../../lib/schemas";
import { createNode } from "../create-node";
import { type RowColumn, RowsField } from "../rows-field";
import {
  type NodeDialogProps,
  SettingsDialog,
  VariableNameField,
} from "../settings-dialog";

type SetFieldsSettings = z.infer<typeof setFieldsSchema>;

const EMPTY_FIELD = { name: "", value: "" };
const COLUMNS: RowColumn[] = [
  { key: "name", label: "Field name", placeholder: "total" },
  { key: "value", label: "Value", placeholder: "{{webhook.body.total}}" },
];

const SetFieldsDialog = ({
  data,
  ...props
}: NodeDialogProps<SetFieldsSettings>) => (
  <SettingsDialog
    {...props}
    title="Set fields"
    description="Collects the values you need under short names. Every value is saved as text."
    schema={setFieldsSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      fields: data.fields ?? [EMPTY_FIELD],
    }}
  >
    <VariableNameField
      example="order"
      property={data.fields?.[0]?.name || "total"}
    />
    <RowsField
      name="fields"
      label="Fields"
      itemLabel="field"
      columns={COLUMNS}
      emptyRow={EMPTY_FIELD}
      minRows={1}
    />
  </SettingsDialog>
);

export const SetFieldsNode = createNode<SetFieldsSettings>({
  displayName: "SetFieldsNode",
  Dialog: SetFieldsDialog,
  describe: ({ variableName, fields }) =>
    variableName && fields
      ? `${variableName}: ${fields.map(({ name }) => name).join(", ")}`
      : undefined,
});
