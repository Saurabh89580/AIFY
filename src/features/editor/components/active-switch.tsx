"use client";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  useSetWorkflowActive,
  useSuspenseWorkflow,
} from "@/features/workflows/hooks/use-workflows";

export const ActiveSwitch = ({ workflowId }: { workflowId: string }) => {
  const { data: workflow } = useSuspenseWorkflow(workflowId);
  const setActive = useSetWorkflowActive();
  const isActive = setActive.isPending
    ? setActive.variables.isActive
    : workflow.isActive;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex items-center gap-2">
          <Label htmlFor="workflow-active" className="max-sm:sr-only">
            Active
          </Label>
          <Switch
            id="workflow-active"
            className="data-[state=unchecked]:bg-muted-foreground/40"
            checked={isActive}
            disabled={setActive.isPending}
            onCheckedChange={(checked) =>
              setActive.mutate({ id: workflowId, isActive: checked })
            }
          />
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" sideOffset={6}>
        {isActive
          ? "Webhooks and schedules start this workflow"
          : "Paused. You can still run it by hand"}
      </TooltipContent>
    </Tooltip>
  );
};
