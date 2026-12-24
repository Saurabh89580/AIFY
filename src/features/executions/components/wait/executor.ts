import type { NodeExecutor } from "@/features/executions/types";
import { parseNodeData } from "../../lib/parse-node-data";
import { WAIT_UNITS, waitSchema } from "../../lib/schemas";

export const waitExecutor: NodeExecutor = async ({ data }) => {
  const { amount, unit } = parseNodeData(waitSchema, data);
  return { sleepMs: amount * WAIT_UNITS[unit] };
};
