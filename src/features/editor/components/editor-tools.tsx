"use client";
import { type Edge, type Node, Panel } from "@xyflow/react";
import {
  type LucideIcon,
  Redo2Icon,
  Undo2Icon,
  WorkflowIcon,
} from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useClipboard } from "../hooks/use-clipboard";
import { useHistory } from "../hooks/use-history";
import { useSaveEditor } from "../hooks/use-save-editor";
import { useShortcuts } from "../hooks/use-shortcuts";
import { useTidyUp } from "../hooks/use-tidy-up";
import { useUnsavedChanges } from "../hooks/use-unsaved-changes";
import type { Graph } from "../lib/graph";

interface ToolButtonProps {
  label: string;
  shortcut?: string;
  icon: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}

const ToolButton = ({
  label,
  shortcut,
  icon: Icon,
  onClick,
  disabled,
}: ToolButtonProps) => (
  <Tooltip>
    <TooltipTrigger asChild>
      {/* Stays focusable while disabled, so that its tooltip still works. */}
      <Button
        size="icon"
        variant="outline"
        className="bg-background aria-disabled:cursor-default aria-disabled:text-muted-foreground/50 dark:bg-background"
        aria-label={label}
        aria-disabled={disabled}
        onClick={disabled ? undefined : onClick}
      >
        <Icon className="size-4" />
      </Button>
    </TooltipTrigger>
    <TooltipContent side="bottom" sideOffset={6}>
      {label}
      {shortcut && <span className="ml-2 opacity-70">{shortcut}</span>}
    </TooltipContent>
  </Tooltip>
);

interface EditorToolsProps {
  workflowId: string;
  nodes: Node[];
  edges: Edge[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
  saved: Graph;
}

/** History, shortcuts and unsaved changes of the canvas it is placed in. */
export const EditorTools = ({
  workflowId,
  saved,
  ...canvas
}: EditorToolsProps) => {
  const isDirty = useUnsavedChanges(canvas.nodes, canvas.edges, saved);
  const { save, isSaving } = useSaveEditor(workflowId);
  const history = useHistory(canvas);
  const { tidyUp, stop } = useTidyUp(canvas);

  const handleUndo = () => {
    stop();
    history.undo();
  };
  const handleRedo = () => {
    stop();
    history.redo();
  };

  useShortcuts({
    ...useClipboard(canvas),
    undo: handleUndo,
    redo: handleRedo,
    save: () => {
      // A failed save is reported by the mutation.
      if (isDirty && !isSaving) save().catch(() => {});
    },
  });

  return (
    <Panel position="top-left">
      <ButtonGroup aria-label="Canvas tools">
        <ToolButton
          label="Undo"
          shortcut="Ctrl/Cmd+Z"
          icon={Undo2Icon}
          onClick={handleUndo}
          disabled={!history.canUndo}
        />
        <ToolButton
          label="Redo"
          shortcut="Ctrl/Cmd+Shift+Z"
          icon={Redo2Icon}
          onClick={handleRedo}
          disabled={!history.canRedo}
        />
        <ToolButton
          label="Tidy up"
          icon={WorkflowIcon}
          onClick={tidyUp}
          disabled={canvas.nodes.length < 2}
        />
      </ButtonGroup>
    </Panel>
  );
};
