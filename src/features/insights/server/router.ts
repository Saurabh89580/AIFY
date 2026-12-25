import z from "zod";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";
import { isTimeZoneName, toCurrentName } from "../lib/time-zone";
import { PERIODS } from "../params";
import {
  getDailyRuns,
  getFailingNodes,
  getNodeTypeDurations,
  getSummary,
} from "./queries";

export const insightsRouter = createTRPCRouter({
  get: protectedProcedure
    .input(
      z.object({
        days: z.literal(PERIODS),
        timeZone: z
          .string()
          .max(64)
          .refine(isTimeZoneName, { message: "Unknown time zone" })
          .transform(toCurrentName),
      }),
    )
    .query(async ({ ctx, input }) => {
      const scope = { ...input, userId: ctx.auth.user.id };
      const [summary, daily, failingNodes, nodeTypes] = await Promise.all([
        getSummary(scope),
        getDailyRuns(scope),
        getFailingNodes(scope),
        getNodeTypeDurations(scope),
      ]);
      return { summary, daily, failingNodes, nodeTypes };
    }),
});
