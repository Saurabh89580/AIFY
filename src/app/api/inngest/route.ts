import { serve } from "inngest/next";
import { inngest } from "@/inngest/client";
import { executeWorkflow } from "@/inngest/function";
import { runSchedules } from "@/inngest/run-schedules";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [executeWorkflow, runSchedules],
  signingKey: process.env.INNGEST_SIGNING_KEY,
  streaming: "allow",
});
