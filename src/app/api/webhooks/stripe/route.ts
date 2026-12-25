import { type NextRequest, NextResponse } from "next/server";
import { CredentialType, NodeType } from "@/generated/prisma";
import { sendWorkflowExecution } from "@/inngest/send";
import prisma from "@/lib/db";
import { decrypt } from "@/lib/encryption";
import { skipPaused } from "@/lib/webhooks/skip-paused";
import { parseStripeEvent } from "@/lib/webhooks/stripe-event";
import { isValidStripeSignature } from "@/lib/webhooks/stripe-signature";

const reject = (status: number, error: string) =>
  NextResponse.json({ success: false, error }, { status });

/** Signing secrets of the workflow's Stripe triggers. */
const getSigningSecrets = async (workflowId: string) => {
  const triggers = await prisma.node.findMany({
    where: { workflowId, type: NodeType.STRIPE_TRIGGER },
    select: { data: true, workflow: { select: { userId: true } } },
  });
  const credentialIds = triggers
    .map(({ data }) => (data as { credentialId?: unknown }).credentialId)
    .filter((id) => typeof id === "string");
  if (credentialIds.length === 0) return [];

  const credentials = await prisma.credential.findMany({
    where: {
      id: { in: credentialIds },
      userId: triggers[0].workflow.userId,
      type: CredentialType.STRIPE_WEBHOOK,
    },
  });
  return credentials.map((credential) => decrypt(credential.value));
};

export async function POST(request: NextRequest) {
  const workflowId = request.nextUrl.searchParams.get("workflowId");
  if (!workflowId) return reject(400, "Missing workflowId");

  // The signature covers the exact bytes, so read text and parse it afterwards.
  const payload = await request.text();
  const header = request.headers.get("stripe-signature");
  const secrets = await getSigningSecrets(workflowId);
  const isSigned = secrets.some((secret) =>
    isValidStripeSignature({ payload, header, secret }),
  );
  if (!isSigned) return reject(401, "Invalid Stripe signature");

  const workflow = await prisma.workflow.findUnique({
    where: { id: workflowId },
    select: { isActive: true },
  });
  if (!workflow?.isActive) return skipPaused();

  const event = parseStripeEvent(payload);
  if (!event) return reject(400, "Invalid Stripe event");

  await sendWorkflowExecution(
    {
      workflowId,
      triggerType: NodeType.STRIPE_TRIGGER,
      initialData: { stripe: event },
    },
    // Stripe redelivers events, and each one should run the workflow once.
    `stripe-${workflowId}-${event.eventId}`,
  );
  return NextResponse.json({ success: true });
}
