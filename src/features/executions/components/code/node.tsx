"use client";

import { createNode } from "../create-node";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";
import { type CodeSettings, codeSchema } from "./schema";

const EXAMPLE = `const items = input.webhook.body.items;
return items.filter((item) => item.price > 100);`;

const CodeDialog = ({ data, ...props }: NodeDialogProps<CodeSettings>) => (
  <SettingsDialog
    {...props}
    title="Code"
    description="Runs JavaScript in a sandbox without network access, for up to one second."
    schema={codeSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      code: data.code ?? "",
    }}
  >
    <VariableNameField example="myCode" property="result" />
    <TextField
      name="code"
      label="JavaScript"
      placeholder={EXAMPLE}
      description="input holds the outputs of the nodes before this one. Return the value to pass on. console.log shows up in the run."
      multiline
    />
  </SettingsDialog>
);

export const CodeNode = createNode<CodeSettings>({
  displayName: "CodeNode",
  Dialog: CodeDialog,
  describe: ({ code }) => code || undefined,
});
