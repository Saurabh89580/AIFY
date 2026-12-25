"use client";

import { DownloadIcon, HistoryIcon, MoreVerticalIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useExportWorkflow } from "../hooks/use-workflow-library";
import { VersionHistorySheet } from "./version-history-sheet";

/**
 * Set by hand: the generated id can differ between server and browser here,
 * because the header loads its data while the page hydrates.
 */
const MENU_BUTTON_ID = "workflow-menu-button";

export const WorkflowMenu = ({ workflowId }: { workflowId: string }) => {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const exportWorkflow = useExportWorkflow(workflowId);

  return (
    <div className="flex items-center gap-1">
      <Button
        size="sm"
        variant="outline"
        aria-label="History"
        onClick={() => setIsHistoryOpen(true)}
      >
        <HistoryIcon className="size-4" />
        <span className="hidden sm:inline">History</span>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            id={MENU_BUTTON_ID}
            size="icon"
            variant="ghost"
            className="size-8"
            aria-label="More workflow actions"
          >
            <MoreVerticalIcon className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" aria-labelledby={MENU_BUTTON_ID}>
          <DropdownMenuItem onSelect={exportWorkflow}>
            <DownloadIcon className="size-4" />
            Export as JSON
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <VersionHistorySheet
        workflowId={workflowId}
        open={isHistoryOpen}
        onOpenChange={setIsHistoryOpen}
      />
    </div>
  );
};
