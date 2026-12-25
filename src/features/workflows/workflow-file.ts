import z from "zod";
import { type WorkflowGraph, workflowGraphSchema } from "./graph-schema";

export const MAX_FILE_BYTES = 1024 * 1024;
export const FILE_TOO_LARGE = "The file is larger than the 1 MB limit";

/** Settings that are secret or that point to something in the owner's account. */
const PRIVATE_SETTINGS = ["credentialId", "webhookUrl", "workflowId"];

const headerSchema = z.object({
  format: z.literal("aify-workflow"),
  version: z.literal(1),
});

const contentSchema = z.object({
  name: z.string().trim().min(1),
  nodes: z.array(z.unknown()),
  edges: z.array(z.unknown()),
});

export class WorkflowFileError extends Error {}

const withoutPrivateSettings = (graph: WorkflowGraph): WorkflowGraph => ({
  nodes: graph.nodes.map((node) => ({
    ...node,
    data: Object.fromEntries(
      Object.entries(node.data ?? {}).filter(
        ([key]) => !PRIVATE_SETTINGS.includes(key),
      ),
    ),
  })),
  edges: graph.edges,
});

export const createWorkflowFile = (name: string, graph: unknown) =>
  JSON.stringify(
    {
      format: "aify-workflow",
      version: 1,
      name,
      // Parsing also drops what the canvas adds, such as measured sizes.
      ...withoutPrivateSettings(workflowGraphSchema.parse(graph)),
    },
    null,
    2,
  );

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    throw new WorkflowFileError("The file isn't valid JSON");
  }
};

const hasDuplicates = (values: string[]) =>
  new Set(values).size !== values.length;

const describeProblem = ({ path, message }: z.core.$ZodIssue) => {
  const [list, index, ...rest] = path;
  if (typeof index !== "number") return message;
  const item = `${list === "nodes" ? "node" : "connection"} ${index + 1}`;
  return `${item} has an invalid ${rest.join(".") || "format"}`;
};

/** Reads an exported file. Throws a WorkflowFileError that explains a bad one. */
export const parseWorkflowFile = (
  text: string,
): { name: string; graph: WorkflowGraph } => {
  if (new TextEncoder().encode(text).length > MAX_FILE_BYTES) {
    throw new WorkflowFileError(FILE_TOO_LARGE);
  }
  const file = parseJson(text);
  if (!headerSchema.safeParse(file).success) {
    throw new WorkflowFileError("This isn't a workflow file exported by AIFY");
  }
  const content = contentSchema.safeParse(file);
  if (!content.success) {
    throw new WorkflowFileError("The file needs a name, nodes and edges");
  }
  const graph = workflowGraphSchema.safeParse(content.data);
  if (!graph.success) {
    const problem = describeProblem(graph.error.issues[0]);
    throw new WorkflowFileError(`The workflow can't be used: ${problem}`);
  }

  const { nodes, edges } = graph.data;
  if (hasDuplicates(nodes.map(({ id }) => id))) {
    throw new WorkflowFileError("Two nodes in the file have the same id");
  }
  const connections = edges.map((edge) =>
    JSON.stringify([
      edge.source,
      edge.sourceHandle || "main",
      edge.target,
      edge.targetHandle || "main",
    ]),
  );
  if (hasDuplicates(connections)) {
    throw new WorkflowFileError("The file has the same connection twice");
  }
  return {
    name: content.data.name,
    graph: withoutPrivateSettings(graph.data),
  };
};
