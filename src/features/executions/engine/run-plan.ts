import type { GraphEdge, GraphNode } from "./graph";

export type WorkflowContext = Record<string, unknown>;

/** The output that a node continues on after it failed for good. */
export const ERROR_OUTPUT = "error";

export interface NodeResult {
  /** Merged into the context under `name`, where later nodes can read it. */
  output?: { name: string; value: unknown };
  /** For branching nodes: the only output whose edges are followed. */
  branch?: string;
  /** Pauses the run for this long after the node. */
  sleepMs?: number;
  /** Runs another workflow, once per input, before the node is finished. */
  runWorkflow?: {
    workflowId: string;
    variableName: string;
    inputs: unknown[];
    isList: boolean;
  };
}

interface RunPlanOptions<T extends GraphNode> {
  /** Nodes in execution order, see `planExecution`. */
  plan: T[];
  edges: GraphEdge[];
  initialContext: WorkflowContext;
  runNode: (node: T, context: WorkflowContext) => Promise<NodeResult>;
}

type Outcome =
  | { status: "done"; result: NodeResult }
  | { status: "skipped" }
  /** The node, or one it depends on, failed. */
  | { status: "failed" };

const isEdgeTaken = ({ sourceHandle }: GraphEdge, { branch }: NodeResult) =>
  branch === undefined
    ? sourceHandle !== ERROR_OUTPUT
    : sourceHandle === branch;

/**
 * Runs every node as soon as all the nodes it depends on have settled, so
 * independent branches run at the same time.
 *
 * A node runs when at least one edge into it is live: its source ran and, if
 * the source branched, the edge leaves from the branch that was taken. The rest
 * is reported as skipped. A node only sees the outputs of nodes that lead to
 * it, which keeps its input the same however fast the other branches are.
 *
 * When a node fails, nothing after it runs, but other branches still finish.
 * Then the first error is thrown.
 */
export const runPlan = async <T extends GraphNode>({
  plan,
  edges,
  initialContext,
  runNode,
}: RunPlanOptions<T>) => {
  const plannedIds = new Set(plan.map((node) => node.id));
  const incoming = new Map<string, GraphEdge[]>();
  for (const edge of edges) {
    if (!plannedIds.has(edge.source)) continue;
    incoming.set(edge.target, [...(incoming.get(edge.target) ?? []), edge]);
  }

  // The plan is sorted, so the ancestors of every source are already known.
  const ancestors = new Map<string, Set<string>>();
  for (const { id } of plan) {
    const ids = new Set<string>();
    for (const { source } of incoming.get(id) ?? []) {
      ids.add(source);
      for (const ancestor of ancestors.get(source) ?? []) ids.add(ancestor);
    }
    ancestors.set(id, ids);
  }

  const results = new Map<string, NodeResult>();
  const errors: unknown[] = [];

  /** Outputs in plan order, so the same names always override each other. */
  const buildContext = (isVisible: (id: string) => boolean) => {
    const context = { ...initialContext };
    for (const { id } of plan) {
      const output = isVisible(id) ? results.get(id)?.output : undefined;
      if (output) context[output.name] = output.value;
    }
    return context;
  };

  const outcomes = new Map<string, Promise<Outcome>>();
  const settle = async (node: T): Promise<Outcome> => {
    const nodeEdges = incoming.get(node.id) ?? [];
    const sources = await Promise.all(
      nodeEdges.map((edge) => outcomes.get(edge.source) as Promise<Outcome>),
    );
    if (sources.some(({ status }) => status === "failed")) {
      return { status: "failed" };
    }
    const isLive =
      nodeEdges.length === 0 ||
      sources.some(
        (source, index) =>
          source.status === "done" &&
          isEdgeTaken(nodeEdges[index], source.result),
      );
    if (!isLive) return { status: "skipped" };

    try {
      const visible = ancestors.get(node.id) as Set<string>;
      const result = await runNode(
        node,
        buildContext((id) => visible.has(id)),
      );
      results.set(node.id, result);
      return { status: "done", result };
    } catch (error) {
      errors.push(error);
      return { status: "failed" };
    }
  };
  for (const node of plan) outcomes.set(node.id, settle(node));

  const settled = await Promise.all(outcomes.values());
  if (errors.length > 0) throw errors[0];

  return {
    context: buildContext(() => true),
    skipped: plan.filter((_, index) => settled[index].status === "skipped"),
  };
};
