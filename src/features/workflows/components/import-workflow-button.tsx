"use client";

import { UploadIcon } from "lucide-react";
import { type ChangeEvent, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useImportWorkflow } from "../hooks/use-workflow-library";
import { FILE_TOO_LARGE, MAX_FILE_BYTES } from "../workflow-file";

export const ImportWorkflowButton = ({ disabled }: { disabled?: boolean }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const importWorkflow = useImportWorkflow();

  const handleFile = async ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    // Lets the same file be chosen again after it was corrected.
    target.value = "";
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      toast.error("Couldn't import the file", { description: FILE_TOO_LARGE });
      return;
    }
    importWorkflow.mutate({ content: await file.text() });
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        aria-label="Workflow file"
        className="hidden"
        onChange={handleFile}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || importWorkflow.isPending}
        onClick={() => inputRef.current?.click()}
      >
        <UploadIcon className="size-4" />
        {importWorkflow.isPending ? "Importing..." : "Import"}
      </Button>
    </>
  );
};
