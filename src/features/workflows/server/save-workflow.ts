import { isDeepStrictEqual } from "node:util";
import type { Prisma } from "@/generated/prisma";
import prisma from "@/lib/db";
import type { WorkflowGraph } from "../graph-schema";

const MAX_VERSIONS = 30;

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * One form for equal graphs. The database doesn't keep the order of nodes and
 * edges, so without sorting, saving an unchanged workflow would look like a change.
 */
const normalize = ({ nodes, edges }: WorkflowGraph) => {
  const graph = {
    nodes: nodes
      .map(({ id, type, position, data }) => ({
        id,
        type,
        position,
        data: data ?? {},
      }))
      .sort((a, b) => compareText(a.id, b.id)),
    edges: edges
      .map((edge) => ({
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle || "main",
        targetHandle: edge.targetHandle || "main",
      }))
      .sort((a, b) => compareText(JSON.stringify(a), JSON.stringify(b))),
  };
  // Drops undefined settings, as the database does.
  return JSON.parse(JSON.stringify(graph)) as typeof graph;
};

type NormalizedGraph = ReturnType<typeof normalize>;

const replaceGraph = async (
  tx: Prisma.TransactionClient,
  workflowId: string,
  { nodes, edges }: NormalizedGraph,
) => {
  // Deleting the nodes also deletes their connections.
  await tx.node.deleteMany({ where: { workflowId } });
  await tx.node.createMany({
    data: nodes.map((node) => ({ ...node, workflowId, name: node.type })),
  });
  await tx.connection.createMany({
    data: edges.map((edge) => ({
      workflowId,
      fromNodeId: edge.source,
      toNodeId: edge.target,
      fromOutput: edge.sourceHandle,
      toInput: edge.targetHandle,
    })),
  });
};

const recordVersion = async (
  tx: Prisma.TransactionClient,
  workflowId: string,
  graph: NormalizedGraph,
) => {
  const newest = await tx.workflowVersion.findFirst({
    where: { workflowId },
    orderBy: { createdAt: "desc" },
  });
  if (newest && isDeepStrictEqual(newest.graph, graph)) return;

  await tx.workflowVersion.create({ data: { workflowId, graph } });
  const outdated = await tx.workflowVersion.findMany({
    where: { workflowId },
    orderBy: { createdAt: "desc" },
    skip: MAX_VERSIONS,
    select: { id: true },
  });
  await tx.workflowVersion.deleteMany({
    where: { id: { in: outdated.map(({ id }) => id) } },
  });
};

const saveGraph = async (
  tx: Prisma.TransactionClient,
  workflowId: string,
  graph: WorkflowGraph,
) => {
  const normalized = normalize(graph);
  await replaceGraph(tx, workflowId, normalized);
  await recordVersion(tx, workflowId, normalized);
};

/** Replaces the graph of a workflow and adds it to the version history. */
export const saveWorkflow = (
  { id, userId }: { id: string; userId: string },
  graph: WorkflowGraph,
) =>
  prisma.$transaction(async (tx) => {
    // Comes first because it locks the workflow, so saves run one at a time.
    const workflow = await tx.workflow.update({
      where: { id, userId },
      data: { updatedAt: new Date() },
    });
    await saveGraph(tx, id, graph);
    return workflow;
  });

/** Creates a workflow that already has a graph. Its node ids must be new. */
export const createWorkflow = (
  data: { name: string; userId: string; isActive: boolean },
  graph: WorkflowGraph,
) =>
  prisma.$transaction(async (tx) => {
    const workflow = await tx.workflow.create({ data });
    await saveGraph(tx, workflow.id, graph);
    return workflow;
  });
