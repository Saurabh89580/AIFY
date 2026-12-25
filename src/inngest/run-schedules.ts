import {
  getSlot,
  isScheduleDue,
  scheduleSchema,
} from "@/features/triggers/lib/schedule";
import { NodeType } from "@/generated/prisma";
import prisma from "@/lib/db";
import { inngest } from "./client";
import type { WorkflowEventData } from "./send";

/** Starts the workflows whose Schedule trigger is due, every 15 minutes. */
export const runSchedules = inngest.createFunction(
  { id: "run-schedules" },
  { cron: "*/15 * * * *" },
  async ({ event, step }) => {
    const slot = getSlot(event.ts ?? Date.now());
    const triggers = await prisma.node.findMany({
      where: {
        type: NodeType.SCHEDULE_TRIGGER,
        workflow: { isActive: true },
      },
      select: { id: true, workflowId: true, data: true },
    });
    const due = triggers.filter(({ data }) => {
      const settings = scheduleSchema.safeParse(data);
      return settings.success && isScheduleDue(settings.data, slot);
    });
    if (due.length === 0) return { started: 0 };

    const time = slot.toISOString();
    await step.sendEvent(
      "start-workflows",
      due.map(({ id, workflowId }) => ({
        name: "workflows/execute.workflow",
        // One run per slot, even when this function is retried.
        id: `schedule-${id}-${time}`,
        data: {
          workflowId,
          triggerType: NodeType.SCHEDULE_TRIGGER,
          triggerNodeId: id,
          initialData: { schedule: { time } },
        } satisfies WorkflowEventData,
      })),
    );
    return { started: due.length };
  },
);
