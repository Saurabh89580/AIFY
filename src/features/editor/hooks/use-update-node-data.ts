import { useReactFlow } from "@xyflow/react";
import { useCallback } from "react";

export const useUpdateNodeData = (nodeId: string) => {
  const { updateNodeData } = useReactFlow();
  return useCallback(
    (data: Record<string, unknown>) => updateNodeData(nodeId, data),
    [nodeId, updateNodeData],
  );
};
