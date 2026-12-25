import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { DEFAULT_CASE, switchSchema } from "./schema";

export const switchExecutor: NodeExecutor = async ({ data, context }) => {
  const settings = parseNodeData(switchSchema, data);
  const value = renderTemplate(settings.value, context).trim();
  const match = settings.cases.find(
    (option) => renderTemplate(option.value, context).trim() === value,
  );
  return { branch: match?.id ?? DEFAULT_CASE };
};
