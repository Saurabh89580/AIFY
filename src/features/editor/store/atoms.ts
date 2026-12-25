import type { ReactFlowInstance } from "@xyflow/react";
import { atom } from "jotai";
import type { Graph } from "../lib/graph";

export const editorAtom = atom<ReactFlowInstance | null>(null);

/** Whether the open workflow differs from what is saved. */
export const hasUnsavedChangesAtom = atom(false);

/** Nodes copied with the keyboard. They can be pasted in another workflow. */
export const clipboardAtom = atom<Graph | null>(null);
