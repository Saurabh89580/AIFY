import { useQueryClient } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { useUpdateWorkflow } from "@/features/workflows/hooks/use-workflows";
import type { NodeType } from "@/generated/prisma";
import { useTRPC } from "@/trpc/client";
import { toGraph } from "../lib/graph";
import { editorAtom } from "../store/atoms";

export const useSaveEditor = (workflowId: string) => {
  const editor = useAtomValue(editorAtom);
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { mutateAsync, isPending } = useUpdateWorkflow();

  const save = async () => {
    if (!editor) return;
    const graph = toGraph(editor.getNodes(), editor.getEdges());
    await mutateAsync({
      id: workflowId,
      nodes: graph.nodes.map((node) => ({
        ...node,
        type: node.type as NodeType,
      })),
      edges: graph.edges,
    });
    // The editor compares itself with this query to find unsaved changes.
    queryClient.setQueryData(
      trpc.workflows.getOne.queryKey({ id: workflowId }),
      (workflow) => workflow && { ...workflow, ...graph },
    );
  };

  return { save, isSaving: isPending };
};
