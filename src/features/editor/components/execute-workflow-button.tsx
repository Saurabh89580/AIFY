import { PlayIcon } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { useExecuteWorkflow } from "@/features/workflows/hooks/use-workflows";
import { useSaveEditor } from "../hooks/use-save-editor";

export const ExecuteWorkflowButton = ({
  workflowId,
}: {
  workflowId: string;
}) => {
  const { save, isSaving } = useSaveEditor(workflowId);
  const { mutateAsync: execute, isPending } = useExecuteWorkflow();

  // Runs read the saved workflow, so save first to run what is on screen.
  const handleExecute = async () => {
    try {
      await save();
      await execute({ id: workflowId });
    } catch {
      // Both mutations report their own errors.
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      whileTap={{ scale: 0.97 }}
    >
      <Button
        size="lg"
        onClick={handleExecute}
        disabled={isSaving || isPending}
      >
        <PlayIcon className="size-4" />
        Execute workflow
      </Button>
    </motion.div>
  );
};
