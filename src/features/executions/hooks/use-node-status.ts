import { useInngestSubscription } from "@inngest/realtime/hooks";
import { atom, useAtomValue, useSetAtom } from "jotai";
import { selectAtom } from "jotai/utils";
import { useCallback, useEffect, useMemo } from "react";
import type { NodeStatus } from "@/components/react-flow/node-status-indicator";
import { fetchWorkflowStatusToken } from "../actions";

interface RunStatuses {
  executionId: string | null;
  nodes: Record<string, NodeStatus>;
}

const noStatuses: RunStatuses = { executionId: null, nodes: {} };

/** Node statuses of the latest run of the workflow that is open. */
export const runStatusesAtom = atom<RunStatuses>(noStatuses);

/** Keeps `runStatusesAtom` up to date. Use once per open workflow. */
export const useWorkflowStatusSubscription = (workflowId: string) => {
  const setStatuses = useSetAtom(runStatusesAtom);
  const refreshToken = useCallback(
    () => fetchWorkflowStatusToken(workflowId),
    [workflowId],
  );
  const { freshData } = useInngestSubscription({
    refreshToken,
    key: workflowId,
  });

  useEffect(() => {
    if (!freshData.length) return;
    setStatuses((current) => {
      let next = current;
      for (const message of freshData) {
        if (message.kind !== "data") continue;
        const { executionId, nodeId, status } = message.data;
        const nodes = next.executionId === executionId ? next.nodes : {};
        next = { executionId, nodes: { ...nodes, [nodeId]: status } };
      }
      return next;
    });
  }, [freshData, setStatuses]);

  useEffect(() => () => setStatuses(noStatuses), [setStatuses]);
};

export const useNodeStatus = (nodeId: string): NodeStatus =>
  useAtomValue(
    useMemo(
      () =>
        selectAtom(runStatusesAtom, ({ nodes }) => nodes[nodeId] ?? "initial"),
      [nodeId],
    ),
  );
