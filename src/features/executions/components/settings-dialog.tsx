"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import {
  type DefaultValues,
  type FieldValues,
  type Resolver,
  useForm,
  useFormContext,
} from "react-hook-form";
import type z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

/** What every node hands to its settings dialog. */
export interface NodeDialogProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  data: Partial<T>;
  onSubmit: (values: T) => void;
}

interface SettingsFormProps<T extends FieldValues> {
  schema: z.ZodType<T>;
  defaultValues: DefaultValues<T>;
  onSubmit: (values: T) => void;
  children: ReactNode;
}

const SettingsForm = <T extends FieldValues>({
  schema,
  defaultValues,
  onSubmit,
  children,
}: SettingsFormProps<T>) => {
  const form = useForm<T>({
    resolver: zodResolver(schema as never) as unknown as Resolver<T>,
    defaultValues,
  });

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((values) => onSubmit(values))}
        className="mt-4 space-y-6"
      >
        {children}
        <DialogFooter>
          <Button type="submit">Save</Button>
        </DialogFooter>
      </form>
    </Form>
  );
};

interface SettingsDialogProps<T extends FieldValues>
  extends SettingsFormProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
}

/**
 * Dialog with a validated form. The form only exists while the dialog is open,
 * so it always starts from the node's saved settings.
 */
export const SettingsDialog = <T extends FieldValues>({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  ...form
}: SettingsDialogProps<T>) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90svh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <SettingsForm
        {...form}
        onSubmit={(values) => {
          onSubmit(values);
          onOpenChange(false);
        }}
      />
    </DialogContent>
  </Dialog>
);

interface TextFieldProps {
  name: string;
  label: string;
  placeholder?: string;
  description?: ReactNode;
  type?: string;
  list?: string;
  multiline?: boolean;
}

export const TextField = ({
  name,
  label,
  description,
  multiline,
  ...input
}: TextFieldProps) => (
  <FormField
    name={name}
    render={({ field }) => (
      <FormItem>
        <FormLabel>{label}</FormLabel>
        <FormControl>
          {multiline ? (
            <Textarea
              placeholder={input.placeholder}
              className="min-h-[100px] font-mono text-sm"
              {...field}
            />
          ) : (
            <Input {...input} {...field} />
          )}
        </FormControl>
        {description && <FormDescription>{description}</FormDescription>}
        <FormMessage />
      </FormItem>
    )}
  />
);

/** Names the node's output, and shows how later nodes read it. */
export const VariableNameField = ({
  example,
  property,
}: {
  example: string;
  property: string;
}) => {
  const name = useFormContext().watch("variableName") || example;
  return (
    <TextField
      name="variableName"
      label="Variable name"
      placeholder={example}
      description={`Later nodes read the result as {{${name}.${property}}}`}
    />
  );
};
