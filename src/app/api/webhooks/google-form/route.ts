import { type NextRequest, NextResponse } from "next/server";
import z from "zod";
import { NodeType } from "@/generated/prisma";
import { sendWorkflowExecution } from "@/inngest/send";
import prisma from "@/lib/db";
import { skipPaused } from "@/lib/webhooks/skip-paused";
import { isValidWebhookToken } from "@/lib/webhooks/webhook-token";

const submissionSchema = z.looseObject({
  formId: z.string().optional(),
  formTitle: z.string().optional(),
  responseId: z.string().optional(),
  timestamp: z.string().optional(),
  respondentEmail: z.string().nullish(),
  responses: z.record(z.string(), z.unknown()).default({}),
});

const reject = (status: number, error: string) =>
  NextResponse.json({ success: false, error }, { status });

export async function POST(request: NextRequest) {
  const workflowId = request.nextUrl.searchParams.get("workflowId");
  const token = request.nextUrl.searchParams.get("token");
  if (!workflowId || !isValidWebhookToken("google-form", workflowId, token)) {
    return reject(401, "Invalid webhook URL");
  }

  const trigger = await prisma.node.findFirst({
    where: { workflowId, type: NodeType.GOOGLE_FORM_TRIGGER },
    select: { workflow: { select: { isActive: true } } },
  });
  if (!trigger) return reject(404, "This workflow has no Google Form trigger");
  if (!trigger.workflow.isActive) return skipPaused();

  const body = await request.json().catch(() => null);
  const submission = submissionSchema.safeParse(body);
  if (!submission.success) return reject(400, "Invalid form submission");

  const { formId, formTitle, responseId, timestamp, respondentEmail } =
    submission.data;
  await sendWorkflowExecution(
    {
      workflowId,
      triggerType: NodeType.GOOGLE_FORM_TRIGGER,
      initialData: {
        googleForm: {
          formId,
          formTitle,
          responseId,
          timestamp,
          respondentEmail,
          responses: submission.data.responses,
          raw: body,
        },
      },
    },
    responseId && `google-form-${workflowId}-${responseId}`,
  );
  return NextResponse.json({ success: true });
}
