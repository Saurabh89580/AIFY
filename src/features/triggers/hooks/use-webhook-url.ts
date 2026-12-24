import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { getAppUrl } from "@/lib/app-url";
import type { TokenSource } from "@/lib/webhooks/webhook-token";
import { useTRPC } from "@/trpc/client";

const PATHS: Record<TokenSource, string> = {
  "google-form": "google-form",
  webhook: "custom",
};

/** The open workflow's private webhook URL. Undefined while it is loading. */
export const useWebhookUrl = (source: TokenSource, enabled: boolean) => {
  const { workflowId } = useParams<{ workflowId: string }>();
  const trpc = useTRPC();
  const { data: token } = useQuery(
    trpc.workflows.getWebhookToken.queryOptions(
      { id: workflowId, source },
      { enabled },
    ),
  );
  return (
    token &&
    `${getAppUrl()}/api/webhooks/${PATHS[source]}?workflowId=${workflowId}&token=${token}`
  );
};
