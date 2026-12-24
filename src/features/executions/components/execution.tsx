"use client";

import { format, formatDistanceToNow } from "date-fns";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSuspenseExecution } from "../hooks/use-executions";
import { formatDuration } from "../lib/format-duration";
import { ExecutionStatusIcon, formatStatus } from "./execution-status";
import { NodeRunList } from "./node-run-list";

export const ExecutionView = ({ executionId }: { executionId: string }) => {
  const { data: execution } = useSuspenseExecution(executionId);
  const { workflow, startedAt, finishedAt, nodeRuns } = execution;
  // A failed node shows its own error in the list.
  const showError =
    execution.error && !nodeRuns.some((run) => run.status === "FAILED");

  return (
    <Card className="shadow-none">
      <CardHeader>
        <div className="flex items-center gap-3">
          <ExecutionStatusIcon status={execution.status} />
          <div>
            <CardTitle>{formatStatus(execution.status)}</CardTitle>
            <CardDescription>
              <Link
                prefetch
                className="text-primary underline-offset-4 hover:underline"
                href={`/workflows/${workflow.id}`}
              >
                {workflow.name}
              </Link>
              {" · started "}
              <time
                dateTime={startedAt.toISOString()}
                title={format(startedAt, "PPpp")}
              >
                {formatDistanceToNow(startedAt, { addSuffix: true })}
              </time>
              {finishedAt && ` · took ${formatDuration(startedAt, finishedAt)}`}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showError && (
          <p className="rounded-md bg-destructive/10 p-3 font-mono text-sm text-red-600 dark:text-red-400">
            {execution.error}
          </p>
        )}
        <NodeRunList runs={nodeRuns} />
        {nodeRuns.length === 0 && execution.output !== null && (
          // Runs from before node runs were recorded.
          <pre className="overflow-auto rounded-md bg-muted p-4 font-mono text-xs">
            {JSON.stringify(execution.output, null, 2)}
          </pre>
        )}
      </CardContent>
    </Card>
  );
};
