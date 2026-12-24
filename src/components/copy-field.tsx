"use client";

import { CopyIcon } from "lucide-react";
import { useId } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

export const copyText = async (text: string, name: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${name} copied`);
  } catch {
    toast.error(`Couldn't copy the ${name.toLowerCase()}`);
  }
};

interface CopyFieldProps {
  label: string;
  /** Undefined while it is loading. */
  value?: string;
}

export const CopyField = ({ label, value }: CopyFieldProps) => {
  const id = useId();
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value ?? "Loading..."}
          readOnly
          className="font-mono text-sm"
        />
        <Button
          type="button"
          variant="outline"
          disabled={!value}
          onClick={() => value && copyText(value, label)}
        >
          <CopyIcon className="size-4" />
          Copy
        </Button>
      </div>
    </div>
  );
};
