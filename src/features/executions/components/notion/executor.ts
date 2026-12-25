import { NonRetriableError } from "inngest";
import { getCredentialSecret } from "@/features/credentials/server/get-credential-secret";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { renderTemplate } from "../../engine/template";
import { bearerToken } from "../../lib/bearer-token";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { toParagraphs, toRichText } from "./blocks";
import { notionSchema } from "./schema";

const API_URL = "https://api.notion.com/v1";
const API_VERSION = "2026-03-11";
const NOTION_ID =
  /^(?:[0-9a-f]{32}|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i;

/** Notion keeps the pages of a database in data sources, usually just one. */
const findDataSourceId = async (
  databaseId: string,
  headers: Record<string, string>,
) => {
  const { text } = await request(`${API_URL}/databases/${databaseId}`, {
    headers,
  });
  const { data_sources } = JSON.parse(text) as {
    data_sources?: { id: string }[];
  };
  if (!data_sources?.length) {
    throw new NonRetriableError(
      "This Notion database has no data source that the integration can use",
    );
  }
  return data_sources[0].id;
};

export const notionExecutor: NodeExecutor = async ({
  data,
  userId,
  context,
}) => {
  const settings = parseNodeData(notionSchema, data);
  const databaseId = renderTemplate(settings.databaseId, context).trim();
  if (!NOTION_ID.test(databaseId)) {
    throw new NonRetriableError(
      "The Notion database ID must be the 32 letters and numbers from the database link",
    );
  }
  const token = await getCredentialSecret({
    id: settings.credentialId,
    userId,
    type: CredentialType.NOTION,
  });
  const headers = {
    Authorization: bearerToken(token),
    "Notion-Version": API_VERSION,
  };

  const { text } = await request(`${API_URL}/pages`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      parent: {
        type: "data_source_id",
        data_source_id: await findDataSourceId(databaseId, headers),
      },
      properties: {
        [settings.titleProperty]: {
          title: toRichText(renderTemplate(settings.title, context)),
        },
      },
      children: toParagraphs(renderTemplate(settings.content ?? "", context)),
    }),
  });

  const { id, url } = JSON.parse(text) as { id: string; url: string };
  return { output: { name: settings.variableName, value: { id, url } } };
};
