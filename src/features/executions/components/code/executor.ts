import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";
import { parseNodeData } from "../../lib/parse-node-data";
import { runInSandbox, SandboxError } from "../../lib/sandbox";
import { codeSchema } from "./schema";

export const codeExecutor: NodeExecutor = async ({ data, context }) => {
  const { variableName, code } = parseNodeData(codeSchema, data);
  try {
    const value = await runInSandbox(code, context);
    return { output: { name: variableName, value } };
  } catch (error) {
    if (!(error instanceof SandboxError)) throw error;
    throw new NonRetriableError(error.message, { cause: error });
  }
};
