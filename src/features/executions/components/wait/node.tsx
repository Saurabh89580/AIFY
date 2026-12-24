"use client";

import type z from "zod";
import { WAIT_UNITS, waitSchema } from "../../lib/schemas";
import { createNode } from "../create-node";
import { SelectField } from "../select-field";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
} from "../settings-dialog";

type WaitSettings = z.infer<typeof waitSchema>;

const UNIT_OPTIONS = Object.keys(WAIT_UNITS).map((unit) => ({
  value: unit,
  label: unit,
}));

const WaitDialog = ({ data, ...props }: NodeDialogProps<WaitSettings>) => (
  <SettingsDialog
    {...props}
    title="Wait"
    description="Pauses the run, then carries on with the next nodes. The longest wait is 7 days."
    schema={waitSchema}
    defaultValues={{ amount: data.amount ?? 5, unit: data.unit ?? "minutes" }}
  >
    <div className="grid grid-cols-2 items-start gap-4">
      <TextField name="amount" label="Wait for" type="number" />
      <SelectField name="unit" label="Unit" options={UNIT_OPTIONS} />
    </div>
  </SettingsDialog>
);

export const WaitNode = createNode<WaitSettings>({
  displayName: "WaitNode",
  Dialog: WaitDialog,
  describe: ({ amount, unit }) =>
    amount && unit
      ? `${amount} ${amount === 1 ? unit.slice(0, -1) : unit}`
      : undefined,
});
