import { NonRetriableError } from "inngest";
import { getCredentialSecret } from "@/features/credentials/server/get-credential-secret";
import type { NodeExecutor } from "@/features/executions/types";
import { CredentialType } from "@/generated/prisma";
import { renderTemplate } from "../../engine/template";
import { bearerToken } from "../../lib/bearer-token";
import { parseNodeData } from "../../lib/parse-node-data";
import { request } from "../../lib/request";
import { gitHubSchema } from "./schema";

/** owner/name. The name can't be "." or "..", which would change the URL. */
const REPOSITORY =
  /^[A-Za-z0-9][A-Za-z0-9_-]{0,38}\/(?!\.{1,2}$)[A-Za-z0-9._-]{1,100}$/;

export const gitHubExecutor: NodeExecutor = async ({
  data,
  userId,
  context,
}) => {
  const settings = parseNodeData(gitHubSchema, data);
  const repository = renderTemplate(settings.repository, context).trim();
  if (!REPOSITORY.test(repository)) {
    throw new NonRetriableError(
      `"${repository.slice(0, 100)}" isn't a repository. Write it as owner/name`,
    );
  }
  const token = await getCredentialSecret({
    id: settings.credentialId,
    userId,
    type: CredentialType.GITHUB,
  });

  const { text } = await request(
    `https://api.github.com/repos/${repository}/issues`,
    {
      method: "POST",
      headers: {
        Authorization: bearerToken(token),
        Accept: "application/vnd.github+json",
        "User-Agent": "AIFY",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        title: renderTemplate(settings.title, context),
        body: renderTemplate(settings.body ?? "", context),
      }),
    },
  );

  const issue = JSON.parse(text) as {
    number: number;
    html_url: string;
    title: string;
  };
  return {
    output: {
      name: settings.variableName,
      value: { number: issue.number, url: issue.html_url, title: issue.title },
    },
  };
};
