"use client";

import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { ErrorView, LoadingView } from "@/components/entity-components";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  useRestoreVersion,
  useWorkflowVersions,
} from "../hooks/use-workflow-library";

const formatAge = (date: Date) =>
  formatDistanceToNow(date, { addSuffix: true });

interface VersionListProps {
  workflowId: string;
  isRestoring: boolean;
  onRestore: (versionId: string) => void;
}

const VersionList = ({
  workflowId,
  isRestoring,
  onRestore,
}: VersionListProps) => {
  const { data: versions, isError } = useWorkflowVersions(workflowId);

  if (isError) return <ErrorView message="Couldn't load the versions" />;
  if (!versions) return <LoadingView message="Loading versions" />;
  if (versions.length === 0) {
    return (
      <p className="px-4 text-sm text-muted-foreground">
        No versions yet. Save the workflow to create the first one.
      </p>
    );
  }
  return (
    <ul className="divide-y overflow-y-auto border-t px-4">
      {versions.map(({ id, createdAt, nodeCount }, index) => (
        <li
          key={id}
          className="flex min-h-16 items-center justify-between gap-4 py-3"
        >
          <div>
            <time
              dateTime={createdAt.toISOString()}
              title={createdAt.toLocaleString()}
              className="block text-sm font-medium first-letter:uppercase"
            >
              {formatAge(createdAt)}
            </time>
            <span className="text-xs text-muted-foreground">
              {nodeCount} {nodeCount === 1 ? "node" : "nodes"}
            </span>
          </div>
          {index === 0 ? (
            <Badge variant="secondary">Current</Badge>
          ) : (
            <Button
              size="sm"
              variant="outline"
              disabled={isRestoring}
              aria-label={`Restore the version from ${formatAge(createdAt)}`}
              onClick={() => onRestore(id)}
            >
              Restore
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
};

interface VersionHistorySheetProps {
  workflowId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const VersionHistorySheet = ({
  workflowId,
  open,
  onOpenChange,
}: VersionHistorySheetProps) => {
  const [versionToRestore, setVersionToRestore] = useState<string>();
  const restoreVersion = useRestoreVersion();

  const handleRestore = () => {
    if (!versionToRestore) return;
    restoreVersion.mutate(
      { versionId: versionToRestore },
      { onSuccess: () => onOpenChange(false) },
    );
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Version history</SheetTitle>
            <SheetDescription>
              Every save that changes the workflow is kept here, up to the last
              30.
            </SheetDescription>
          </SheetHeader>
          <VersionList
            workflowId={workflowId}
            isRestoring={restoreVersion.isPending}
            onRestore={setVersionToRestore}
          />
        </SheetContent>
      </Sheet>
      <AlertDialog
        open={versionToRestore !== undefined}
        onOpenChange={(isOpen) => !isOpen && setVersionToRestore(undefined)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restore this version?</AlertDialogTitle>
            <AlertDialogDescription>
              It replaces the workflow right away. Changes you haven't saved are
              lost, but every saved version stays in the history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore}>
              Restore
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
