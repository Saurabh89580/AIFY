import { createId } from "@paralleldrive/cuid2";
import { TRIGGER_TYPES } from "@/features/executions/node-catalog";
import { NodeType } from "@/generated/prisma";
import type { WorkflowGraph } from "./graph-schema";

/** A copy that can be saved next to the original: node ids are unique in the database. */
export const withNewIds = ({ nodes, edges }: WorkflowGraph): WorkflowGraph => {
  const newIds = new Map(nodes.map(({ id }) => [id, createId()]));
  const getNewId = (id: string) => newIds.get(id) ?? id;
  return {
    nodes: nodes.map((node) => ({ ...node, id: getNewId(node.id) })),
    edges: edges.map((edge) => ({
      ...edge,
      source: getNewId(edge.source),
      target: getNewId(edge.target),
    })),
  };
};

export const hasSchedule = ({ nodes }: WorkflowGraph) =>
  nodes.some(({ type }) => type === NodeType.SCHEDULE_TRIGGER);

/** Whether anything other than its owner can start the workflow. */
export const startsByItself = ({ nodes }: WorkflowGraph) =>
  nodes.some(
    ({ type }) =>
      type !== NodeType.MANUAL_TRIGGER && TRIGGER_TYPES.includes(type),
  );

export const countNodes = ({ nodes }: WorkflowGraph) =>
  nodes.filter(({ type }) => type !== NodeType.INITIAL).length;
