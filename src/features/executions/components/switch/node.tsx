"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { createNode } from "../create-node";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
} from "../settings-dialog";
import {
  createCaseId,
  DEFAULT_CASE,
  MAX_CASES,
  type SwitchSettings,
  switchSchema,
} from "./schema";

const CaseRows = () => {
  const { control, getValues } = useFormContext<SwitchSettings>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "cases",
    keyName: "key",
  });

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">Cases</p>
      {fields.map((row, index) => (
        <FormField
          key={row.key}
          control={control}
          name={`cases.${index}.value`}
          render={({ field }) => (
            <FormItem>
              <div className="flex gap-2">
                <FormControl>
                  <Input
                    aria-label={`Case ${index + 1}`}
                    placeholder="paid"
                    {...field}
                  />
                </FormControl>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove case ${index + 1}`}
                  disabled={fields.length === 1}
                  onClick={() => remove(index)}
                >
                  <XIcon className="size-4" />
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={fields.length >= MAX_CASES}
        onClick={() =>
          append({ id: createCaseId(getValues("cases")), value: "" })
        }
      >
        <PlusIcon className="size-4" />
        Add case
      </Button>
    </div>
  );
};

const SwitchDialog = ({ data, ...props }: NodeDialogProps<SwitchSettings>) => (
  <SettingsDialog
    {...props}
    title="Switch"
    description="Continues on the output of the first case that equals the value, or on the default output when none does."
    schema={switchSchema}
    defaultValues={{
      value: data.value ?? "",
      cases: data.cases ?? [{ id: createCaseId([]), value: "" }],
    }}
  >
    <TextField
      name="value"
      label="Value"
      placeholder="{{webhook.body.status}}"
    />
    <CaseRows />
  </SettingsDialog>
);

export const SwitchNode = createNode<SwitchSettings>({
  displayName: "SwitchNode",
  Dialog: SwitchDialog,
  describe: ({ value }) => value || undefined,
  getOutputs: ({ cases = [] }) => [
    ...cases.map(({ id, value }) => ({ id, label: value })),
    { id: DEFAULT_CASE, label: "default" },
  ],
});
