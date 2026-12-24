import type { NodeResult, WorkflowContext } from "./engine/run-plan";

export type { NodeResult, WorkflowContext };

export interface NodeExecutorParams {
  data: Record<string, unknown>;
  userId: string;
  context: WorkflowContext;
}

/**
 * Does the work of one node. Status updates, retries and logging are handled by
 * the workflow function. Throw NonRetriableError when a retry can't help.
 */
export type NodeExecutor = (params: NodeExecutorParams) => Promise<NodeResult>;
