import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { editorAtom } from "@/features/editor/store/atoms";
import type { Workflow } from "@/generated/prisma";
import { useTRPC } from "@/trpc/client";
import { createWorkflowFile } from "../workflow-file";

const useWorkflowCreated = () => {
  const queryClient = useQueryClient();
  const trpc = useTRPC();

  return ({ name, isActive }: Workflow) => {
    toast.success(`Created "${name}"`, {
      description: isActive
        ? undefined
        : "It's paused, so its triggers don't start it yet.",
    });
    queryClient.invalidateQueries(trpc.workflows.getMany.queryFilter());
  };
};

export const useDuplicateWorkflow = () => {
  const trpc = useTRPC();
  const onCreated = useWorkflowCreated();

  return useMutation(
    trpc.workflows.duplicate.mutationOptions({
      onSuccess: onCreated,
      onError: (error) => {
        toast.error(`Couldn't duplicate the workflow: ${error.message}`);
      },
    }),
  );
};

export const useImportWorkflow = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const onCreated = useWorkflowCreated();

  return useMutation(
    trpc.workflows.importFile.mutationOptions({
      onSuccess: (workflow) => {
        onCreated(workflow);
        router.push(`/workflows/${workflow.id}`);
      },
      onError: (error) => {
        toast.error("Couldn't import the file", { description: error.message });
      },
    }),
  );
};

export const useCreateFromTemplate = () => {
  const trpc = useTRPC();
  const router = useRouter();
  const onCreated = useWorkflowCreated();

  return useMutation(
    trpc.workflows.createFromTemplate.mutationOptions({
      onSuccess: (workflow) => {
        onCreated(workflow);
        router.push(`/workflows/${workflow.id}`);
      },
      onError: (error) => {
        toast.error(`Couldn't use the template: ${error.message}`);
      },
    }),
  );
};

export const useWorkflowVersions = (id: string) => {
  const trpc = useTRPC();
  return useQuery(trpc.workflows.getVersions.queryOptions({ id }));
};

export const useRestoreVersion = () => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const editor = useAtomValue(editorAtom);

  return useMutation(
    trpc.workflows.restoreVersion.mutationOptions({
      onSuccess: async ({ id }) => {
        queryClient.invalidateQueries(
          trpc.workflows.getVersions.queryFilter({ id }),
        );
        queryClient.invalidateQueries(trpc.workflows.getMany.queryFilter());
        const { nodes, edges } = await queryClient.fetchQuery({
          ...trpc.workflows.getOne.queryOptions({ id }),
          staleTime: 0,
        });
        // The canvas keeps its own copy of the graph.
        editor?.setNodes(nodes);
        editor?.setEdges(edges);
        toast.success("Version restored");
      },
      onError: (error) => {
        toast.error(`Couldn't restore the version: ${error.message}`);
      },
    }),
  );
};

const downloadJson = (fileName: string, content: string) => {
  const url = URL.createObjectURL(
    new Blob([content], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

const toFileName = (name: string) =>
  `${name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "workflow"}.json`;

/** Downloads what is on the canvas, including changes that aren't saved yet. */
export const useExportWorkflow = (id: string) => {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const editor = useAtomValue(editorAtom);

  return () => {
    const workflow = queryClient.getQueryData(
      trpc.workflows.getOne.queryKey({ id }),
    );
    if (!editor || !workflow) return;
    const graph = { nodes: editor.getNodes(), edges: editor.getEdges() };
    downloadJson(
      toFileName(workflow.name),
      createWorkflowFile(workflow.name, graph),
    );
    toast.success("Workflow exported", {
      description:
        "Credentials and Slack and Discord webhook URLs are left out.",
    });
  };
};
