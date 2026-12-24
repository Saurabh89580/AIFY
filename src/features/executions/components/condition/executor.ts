import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";
import { evaluateCondition } from "../../engine/condition";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { conditionSchema } from "../../lib/schemas";

export const conditionExecutor: NodeExecutor = async ({ data, context }) => {
  const { left, operator, right = "" } = parseNodeData(conditionSchema, data);
  try {
    const result = evaluateCondition(
      renderTemplate(left, context),
      operator,
      renderTemplate(right, context),
    );
    return { branch: result ? "true" : "false" };
  } catch (error) {
    throw new NonRetriableError(
      error instanceof Error ? error.message : "Couldn't check the condition",
    );
  }
};
