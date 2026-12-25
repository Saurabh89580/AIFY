import { NonRetriableError } from "inngest";
import type z from "zod";
import { getCredentialSecret } from "@/features/credentials/server/get-credential-secret";
import type {
  NodeExecutor,
  WorkflowContext,
} from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { renderTemplate } from "../../engine/template";
import { bearerToken } from "../../lib/bearer-token";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { httpRequestSchema } from "../../lib/schemas";
import type { headersSchema } from "./schema";

const METHODS_WITH_BODY = ["POST", "PUT", "PATCH"];

const renderBody = (template: string, context: WorkflowContext) => {
  const body = renderTemplate(template, context);
  try {
    JSON.parse(body);
  } catch {
    throw new NonRetriableError(
      "The request body isn't valid JSON once its variables are filled in. Use {{json variable}} for text and objects, without quotes around it.",
    );
  }
  return body;
};

const renderHeaders = (
  rows: z.infer<typeof headersSchema>,
  context: WorkflowContext,
) =>
  Object.fromEntries(
    rows.map(({ name, value: template }) => {
      const value = renderTemplate(template, context).trim();
      // The message leaves the value out, because it can be a secret.
      if (!/^[\t\x20-\x7e\x80-\xff]*$/.test(value)) {
        throw new NonRetriableError(
          `The value of the header "${name}" has a line break or a character that headers can't contain`,
        );
      }
      // Must match the name of the default header to replace it.
      const isContentType = name.toLowerCase() === "content-type";
      return [isContentType ? "Content-Type" : name, value];
    }),
  );

export const httpRequestExecutor: NodeExecutor = async ({
  data,
  userId,
  context,
}) => {
  const settings = parseNodeData(httpRequestSchema, data);
  const { method, variableName, credentialId } = settings;

  const body =
    METHODS_WITH_BODY.includes(method) && settings.body
      ? renderBody(settings.body, context)
      : undefined;
  const headers = renderHeaders(settings.headers ?? [], context);
  if (credentialId) {
    const token = await getCredentialSecret({
      id: credentialId,
      userId,
      type: CredentialType.HTTP_BEARER,
    });
    headers.Authorization = bearerToken(token);
  }

  const url = renderTemplate(settings.endpoint, context);
  const { status, statusText, contentType, text } = await request(url, {
    method,
    body,
    headers,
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
