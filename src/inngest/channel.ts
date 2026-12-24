import { channel, topic } from "@inngest/realtime";

export interface NodeStatusMessage {
  executionId: string;
  nodeId: string;
  status: "loading" | "success" | "error";
}

/** Live node statuses of one workflow, which only its owner can subscribe to. */
export const workflowChannel = channel(
  (workflowId: string) => `workflow:${workflowId}`,
).addTopic(topic("node-status").type<NodeStatusMessage>());
