import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { setFieldsSchema } from "../../lib/schemas";

export const setFieldsExecutor: NodeExecutor = async ({ data, context }) => {
  const { variableName, fields } = parseNodeData(setFieldsSchema, data);
  return {
    output: {
      name: variableName,
      value: Object.fromEntries(
        fields.map(({ name, value }) => [name, renderTemplate(value, context)]),
      ),
    },
  };
};
