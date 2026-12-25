import { createId } from "@paralleldrive/cuid2";
import type { Edge, Node } from "@xyflow/react";
import { useAtom } from "jotai";
import type { Dispatch, SetStateAction } from "react";
import { toast } from "sonner";
import { NodeType } from "@/generated/prisma";
import {
  cloneGraph,
  copySelection,
  withoutManualTriggers,
} from "../lib/clipboard";
import type { Graph } from "../lib/graph";
import { clipboardAtom } from "../store/atoms";

interface ClipboardOptions {
  nodes: Node[];
  edges: Edge[];
  setNodes: Dispatch<SetStateAction<Node[]>>;
  setEdges: Dispatch<SetStateAction<Edge[]>>;
}

export const useClipboard = ({
  nodes,
  edges,
  setNodes,
  setEdges,
}: ClipboardOptions) => {
  const [clipboard, setClipboard] = useAtom(clipboardAtom);

  const insert = (source: Graph) => {
    const hasManualTrigger = nodes.some(
      (node) => node.type === NodeType.MANUAL_TRIGGER,
    );
    const allowed = hasManualTrigger ? withoutManualTriggers(source) : source;
    if (allowed.nodes.length < source.nodes.length) {
      toast.error("A workflow can only have one manual trigger.");
    }
    if (allowed.nodes.length === 0) return;

    const copy = cloneGraph(allowed, createId);
    setNodes((current) => [
      ...current
        .filter((node) => node.type !== NodeType.INITIAL)
        .map((node) => ({ ...node, selected: false })),
      ...copy.nodes.map((node) => ({ ...node, selected: true })),
    ]);
    setEdges((current) => [
      ...current.map((edge) => ({ ...edge, selected: false })),
      ...copy.edges,
    ]);
    return copy;
  };

  return {
    copy: () => {
      const selection = copySelection(nodes, edges);
      if (selection.nodes.length > 0) setClipboard(selection);
    },
    paste: () => {
      const pasted = clipboard && insert(clipboard);
      // Pasting again continues from the last copy instead of covering it.
      if (pasted) setClipboard(pasted);
    },
    duplicate: () => {
      const selection = copySelection(nodes, edges);
      if (selection.nodes.length > 0) insert(selection);
    },
  };
};
