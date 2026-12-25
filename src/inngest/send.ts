import { createId } from "@paralleldrive/cuid2";
import type { NodeType } from "@/generated/prisma";
import { inngest } from "./client";

export interface WorkflowEventData {
  workflowId: string;
  /** The trigger that fired. Only nodes connected to it are run. */
  triggerType: NodeType;
  /** Set when only one of several triggers of that type fired. */
  triggerNodeId?: string;
  initialData?: Record<string, unknown>;
  /** A failed execution whose finished nodes this run doesn't repeat. */
  retryOf?: string;
  /** Workflows that led to this run through Run workflow nodes. */
  callers?: string[];
  isListItem?: boolean;
}

/**
 * Queues a run. Inngest drops events whose id it has already seen, so pass a
 * stable `eventId` when the sender may deliver the same event twice.
 */
export const sendWorkflowExecution = (
  data: WorkflowEventData,
  eventId: string = createId(),
) => inngest.send({ name: "workflows/execute.workflow", data, id: eventId });
