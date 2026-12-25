import { createHash } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { NodeType } from "@/generated/prisma";
import { sendWorkflowExecution } from "@/inngest/send";
import prisma from "@/lib/db";
import { skipPaused } from "@/lib/webhooks/skip-paused";
import {
  MAX_WEBHOOK_BYTES,
  parseWebhookBody,
} from "@/lib/webhooks/webhook-body";
import { isValidWebhookToken } from "@/lib/webhooks/webhook-token";

const reject = (status: number, error: string) =>
  NextResponse.json({ success: false, error }, { status });

export async function POST(request: NextRequest) {
  // What's left after these two is passed on, so the token never is.
  const { workflowId, token, ...query } = Object.fromEntries(
    request.nextUrl.searchParams,
  );
  if (!workflowId || !isValidWebhookToken("webhook", workflowId, token)) {
    return reject(401, "Invalid webhook URL");
  }

  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_WEBHOOK_BYTES) {
    return reject(413, "The request is larger than the 200 KB limit");
  }

  const trigger = await prisma.node.findFirst({
    where: { workflowId, type: NodeType.WEBHOOK_TRIGGER },
    select: { workflow: { select: { isActive: true } } },
  });
  if (!trigger) return reject(404, "This workflow has no webhook trigger");
  if (!trigger.workflow.isActive) return skipPaused();

  const key = request.headers.get("idempotency-key");
  await sendWorkflowExecution(
    {
      workflowId,
      triggerType: NodeType.WEBHOOK_TRIGGER,
      initialData: {
        webhook: {
          body: parseWebhookBody(text, request.headers.get("content-type")),
          query,
        },
      },
    },
    key
      ? `webhook-${workflowId}-${createHash("sha256").update(key).digest("hex")}`
      : undefined,
  );
  return NextResponse.json({ success: true });
}
