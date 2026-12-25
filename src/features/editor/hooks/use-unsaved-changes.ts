import type { Edge, Node } from "@xyflow/react";
import { useSetAtom } from "jotai";
import { useEffect, useMemo } from "react";
import { type Graph, graphKey, toGraph } from "../lib/graph";
import { hasUnsavedChangesAtom } from "../store/atoms";

const LEAVE_MESSAGE = "You have unsaved changes. Leave without saving?";

const opensHere = (event: MouseEvent, link: HTMLAnchorElement) =>
  event.button === 0 &&
  !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) &&
  (!link.target || link.target === "_self") &&
  !link.hasAttribute("download");

/** Tracks unsaved changes and asks before the page is left with some. */
export const useUnsavedChanges = (
  nodes: Node[],
  edges: Edge[],
  saved: Graph,
) => {
  const setHasUnsavedChanges = useSetAtom(hasUnsavedChangesAtom);
  const savedKey = useMemo(() => graphKey(saved), [saved]);
  const key = useMemo(() => graphKey(toGraph(nodes, edges)), [nodes, edges]);
  const isDirty = key !== savedKey;

  useEffect(() => {
    setHasUnsavedChanges(isDirty);
    return () => setHasUnsavedChanges(false);
  }, [isDirty, setHasUnsavedChanges]);

  useEffect(() => {
    if (!isDirty) return;
    const handleUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Links inside the app don't unload the page.
    const handleClick = (event: MouseEvent) => {
      const link =
        event.target instanceof Element && event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || !opensHere(event, link)) {
        return;
      }
      if (link.origin !== location.origin) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", handleUnload);
    document.addEventListener("click", handleClick, { capture: true });
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      document.removeEventListener("click", handleClick, { capture: true });
    };
  }, [isDirty]);

  return isDirty;
};
