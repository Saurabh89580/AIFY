import { useAtomValue } from "jotai";
import { useUpdateWorkflow } from "@/features/workflows/hooks/use-workflows";
import type { NodeType } from "@/generated/prisma";
import { editorAtom } from "../store/atoms";

export const useSaveEditor = (workflowId: string) => {
  const editor = useAtomValue(editorAtom);
  const { mutateAsync, isPending } = useUpdateWorkflow();

  const save = async () => {
    if (!editor) return;
    await mutateAsync({
      id: workflowId,
      nodes: editor.getNodes().map(({ id, type, position, data }) => ({
        id,
        type: type as NodeType,
        position,
        data,
      })),
      edges: editor.getEdges(),
    });
  };

  return { save, isSaving: isPending };
};
