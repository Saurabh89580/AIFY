import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";
import { renderTemplate } from "../../engine/template";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { httpRequestSchema } from "../../lib/schemas";

const METHODS_WITH_BODY = ["POST", "PUT", "PATCH"];

export const httpRequestExecutor: NodeExecutor = async ({ data, context }) => {
  const settings = parseNodeData(httpRequestSchema, data);
  const { method, variableName } = settings;

  let body: string | undefined;
  if (METHODS_WITH_BODY.includes(method) && settings.body) {
    body = renderTemplate(settings.body, context);
    try {
      JSON.parse(body);
    } catch {
      throw new NonRetriableError(
        "The request body isn't valid JSON once its variables are filled in. Use {{json variable}} for text and objects, without quotes around it.",
      );
    }
  }

  const url = renderTemplate(settings.endpoint, context);
  const { status, statusText, contentType, text } = await request(url, {
    method,
    body,
  });
  const isJson = /[/+]json/.test(contentType) && text !== "";

  return {
    output: {
      name: variableName,
      value: {
        httpResponse: {
          status,
          statusText,
          data: isJson ? JSON.parse(text) : text,
        },
      },
    },
  };
};
