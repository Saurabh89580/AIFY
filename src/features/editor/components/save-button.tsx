"use client";
import { useAtomValue } from "jotai";
import { CheckIcon, SaveIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSaveEditor } from "../hooks/use-save-editor";
import { hasUnsavedChangesAtom } from "../store/atoms";

const getLabel = (isSaving: boolean, hasChanges: boolean) => {
  if (isSaving) return "Saving...";
  return hasChanges ? "Save" : "Saved";
};

export const EditorSaveButton = ({ workflowId }: { workflowId: string }) => {
  const { save, isSaving } = useSaveEditor(workflowId);
  const hasChanges = useAtomValue(hasUnsavedChangesAtom);
  const Icon = hasChanges || isSaving ? SaveIcon : CheckIcon;

  return (
    <Button
      size="sm"
      variant={hasChanges ? "default" : "outline"}
      // A failed save is reported by the mutation.
      onClick={() => save().catch(() => {})}
      disabled={isSaving || !hasChanges}
    >
      <Icon className="size-4" /> {getLabel(isSaving, hasChanges)}
    </Button>
  );
};
