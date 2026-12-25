import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";
import { NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { runWorkflowSchema } from "./schema";

const MAX_DEPTH = 5;
const MAX_ITEMS = 50;

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/** Checks and prepares the runs. The workflow function then starts them. */
export const runWorkflowExecutor: NodeExecutor = async ({
  data,
  userId,
  context,
  callers = [],
  isListItem = false,
}) => {
  const settings = parseNodeData(runWorkflowSchema, data);
  const { workflowId, variableName } = settings;
  const isList = settings.mode === "each";

  if (callers.includes(workflowId)) {
    throw new NonRetriableError("A workflow can't run itself");
  }
  if (callers.length >= MAX_DEPTH) {
    throw new NonRetriableError(
      `Workflows can run each other at most ${MAX_DEPTH} levels deep`,
    );
  }
  if (isList && isListItem) {
    // Lists inside lists would multiply into thousands of runs.
    throw new NonRetriableError(
      "A workflow that runs for every item of a list can't start another list",
    );
  }

  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, userId },
    select: {
      nodes: { where: { type: NodeType.MANUAL_TRIGGER }, select: { id: true } },
    },
  });
  if (!workflow) {
    throw new NonRetriableError("The workflow to run no longer exists");
  }
  if (workflow.nodes.length === 0) {
    throw new NonRetriableError(
      "The workflow to run needs a manual trigger, where it starts",
    );
  }

  const input = parseJson(renderTemplate(settings.input, context));
  if (isList && !Array.isArray(input)) {
    throw new NonRetriableError(
      "The input isn't a list. Use {{json variable}} to pass one on",
    );
  }
  const inputs = isList ? (input as unknown[]) : [input];
  if (inputs.length > MAX_ITEMS) {
    throw new NonRetriableError(
      `The list has ${inputs.length} items, and the limit is ${MAX_ITEMS}`,
    );
  }
  return { runWorkflow: { workflowId, variableName, inputs, isList } };
};
