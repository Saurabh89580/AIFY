import type { NodeResult, WorkflowContext } from "./engine/run-plan";

export type { NodeResult, WorkflowContext };

export interface NodeExecutorParams {
  data: Record<string, unknown>;
  userId: string;
  context: WorkflowContext;
  /** The same for every attempt at this node in this run. */
  idempotencyKey: string;
  /** Workflows that led to this run through Run workflow nodes, itself last. */
  callers?: string[];
  /** Whether this run handles one item of another workflow's list. */
  isListItem?: boolean;
}

/**
 * Does the work of one node. Status updates, retries and logging are handled by
 * the workflow function. Throw NonRetriableError when a retry can't help.
 */
export type NodeExecutor = (params: NodeExecutorParams) => Promise<NodeResult>;
