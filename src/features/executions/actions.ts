"use server";

import { getSubscriptionToken } from "@inngest/realtime";
import { headers } from "next/headers";
import { workflowChannel } from "@/inngest/channel";
import { inngest } from "@/inngest/client";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export const fetchWorkflowStatusToken = async (workflowId: string) => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) throw new Error("Not signed in");
  await prisma.workflow.findUniqueOrThrow({
    where: { id: workflowId, userId: session.user.id },
    select: { id: true },
  });

  return getSubscriptionToken(inngest, {
    channel: workflowChannel(workflowId),
    topics: ["node-status"],
  });
};
