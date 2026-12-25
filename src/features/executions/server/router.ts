import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import z from "zod";
import { PAGINATION } from "@/configs/constants";
import { ExecutionStatus } from "@/generated/prisma";
import { sendWorkflowExecution } from "@/inngest/send";
import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

export const executionsRouter = createTRPCRouter({
  /** Runs a failed execution again, from the nodes that didn't succeed. */
  retry: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const failed = await prisma.execution.findFirstOrThrow({
        where: { id: input.id, workflow: { userId: ctx.auth.user.id } },
      });
      const { workflowId, triggerType, triggerNodeId, triggerData } = failed;
      if (failed.status !== ExecutionStatus.FAILED || !triggerType) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This run can't be tried again",
        });
      }

      // Created here, and not by the background job, so that it can be opened.
      const inngestEventId = createId();
      const execution = await prisma.execution.create({
        data: {
          workflowId,
          inngestEventId,
          triggerType,
          triggerNodeId,
          triggerData: triggerData ?? undefined,
          retryOfId: failed.id,
        },
      });
      try {
        await sendWorkflowExecution(
          {
            workflowId,
            triggerType,
            triggerNodeId: triggerNodeId ?? undefined,
            initialData: (triggerData ?? {}) as Record<string, unknown>,
            retryOf: failed.id,
          },
          inngestEventId,
        );
      } catch (error) {
        await prisma.execution.delete({ where: { id: execution.id } });
        throw error;
      }
      return { id: execution.id };
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(({ ctx, input }) => {
      return prisma.execution.findFirstOrThrow({
        where: { id: input.id, workflow: { userId: ctx.auth.user.id } },
        include: {
          workflow: {
            select: { id: true, name: true },
          },
          nodeRuns: { orderBy: { position: "asc" } },
        },
      });
    }),
  getMany: protectedProcedure
    .input(
      z.object({
        page: z.number().default(PAGINATION.DEFAULT_PAGE),
        pageSize: z
          .number()
          .min(PAGINATION.MIN_PAGE_SIZE)
          .max(PAGINATION.MAX_PAGE_SIZE)
          .default(PAGINATION.DEFAULT_PAGE_SIZE),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { page, pageSize } = input;
      const [items, totalCount] = await Promise.all([
        prisma.execution.findMany({
          skip: (page - 1) * pageSize,
          take: pageSize,
          where: {
            workflow: {
              userId: ctx.auth.user.id,
            },
          },
          orderBy: {
            startedAt: "desc",
          },
          include: {
            workflow: {
              select: { id: true, name: true },
            },
          },
        }),
        prisma.execution.count({
          where: {
            workflow: {
              userId: ctx.auth.user.id,
            },
          },
        }),
      ]);
      const totalPages = Math.ceil(totalCount / pageSize);
      const hasNextPage = page < totalPages;
      const hasPreviousPage = page > 1;

      return {
        items,
        page,
        pageSize,
        totalCount,
        totalPages,
        hasNextPage,
        hasPreviousPage,
      };
    }),
});
