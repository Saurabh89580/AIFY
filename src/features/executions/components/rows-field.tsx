"use client";

import { PlusIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface RowColumn {
  key: string;
  label: string;
  placeholder?: string;
  /** Shows a select with these options instead of a text input. */
  options?: { value: string; label: string }[];
}

interface RowsFieldProps {
  name: string;
  label: string;
  /** What one row is called on the buttons, such as "field". */
  itemLabel: string;
  columns: RowColumn[];
  emptyRow: Record<string, string>;
  minRows?: number;
  description?: ReactNode;
}

const Cell = ({
  name,
  label,
  column: { placeholder, options },
}: {
  name: string;
  label: string;
  column: RowColumn;
}) => (
  <FormField
    name={name}
    render={({ field }) => (
      <FormItem className="min-w-0 flex-1">
        {options ? (
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger aria-label={label} className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <FormControl>
            <Input aria-label={label} placeholder={placeholder} {...field} />
          </FormControl>
        )}
        <FormMessage />
      </FormItem>
    )}
  />
);

/** Edits a list of small objects, one row each. */
export const RowsField = ({
  name,
  label,
  itemLabel,
  columns,
  emptyRow,
  minRows = 0,
  description,
}: RowsFieldProps) => {
  const { control } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name });

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">{label}</p>
      {fields.map((row, index) => (
        <div key={row.id} className="flex items-start gap-2">
          {columns.map((column) => (
            <Cell
              key={column.key}
              name={`${name}.${index}.${column.key}`}
              label={`${column.label} ${index + 1}`}
              column={column}
            />
          ))}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Remove ${itemLabel} ${index + 1}`}
            disabled={fields.length <= minRows}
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
        onClick={() => append(emptyRow)}
      >
        <PlusIcon className="size-4" />
        Add {itemLabel}
      </Button>
      {description && (
        <p className="text-muted-foreground text-sm">{description}</p>
      )}
    </div>
  );
};
