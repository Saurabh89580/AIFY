import { credentialsRouter } from "@/features/credentials/server/router";
import { excutionsRouter } from "@/features/executions/server/router";
import { workflowsRouter } from "@/features/workflows/server/router";
import { createTRPCRouter } from "../init";

export const appRouter = createTRPCRouter({
  workflows: workflowsRouter,
  credentials: credentialsRouter,
  executions: excutionsRouter,
});
export type AppRouter = typeof appRouter;
