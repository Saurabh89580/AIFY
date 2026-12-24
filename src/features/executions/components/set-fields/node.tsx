"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useFieldArray, useFormContext } from "react-hook-form";
import type z from "zod";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { setFieldsSchema } from "../../lib/schemas";
import { createNode } from "../create-node";
import {
  type NodeDialogProps,
  SettingsDialog,
  VariableNameField,
} from "../settings-dialog";

type SetFieldsSettings = z.infer<typeof setFieldsSchema>;

const EMPTY_FIELD = { name: "", value: "" };
const COLUMNS = [
  { key: "name", label: "Field name", placeholder: "total" },
  { key: "value", label: "Value", placeholder: "{{webhook.body.total}}" },
] as const;

const FieldRows = () => {
  const { control } = useFormContext<SetFieldsSettings>();
  const { fields, append, remove } = useFieldArray({ control, name: "fields" });

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">Fields</p>
      {fields.map((row, index) => (
        <div key={row.id} className="flex items-start gap-2">
          {COLUMNS.map(({ key, label, placeholder }) => (
            <FormField
              key={key}
              control={control}
              name={`fields.${index}.${key}`}
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormControl>
                    <Input
                      aria-label={`${label} ${index + 1}`}
                      placeholder={placeholder}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove field ${index + 1}`}
            disabled={fields.length === 1}
            onClick={() => remove(index)}
          >
            <XIcon className="size-4" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => append(EMPTY_FIELD)}
      >
        <PlusIcon className="size-4" />
        Add field
      </Button>
    </div>
  );
};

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
    <FieldRows />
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
