"use client";

import {
  CheckCircle2Icon,
  ChevronRightIcon,
  Loader2Icon,
  MinusCircleIcon,
  XCircleIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { NodeIcon } from "@/components/node-icon";
import type { NodeRun, NodeRunStatus } from "@/generated/prisma";
import { cn } from "@/lib/utils";
import { formatDuration } from "../lib/format-duration";
import { NODE_CATALOG } from "../node-catalog";

const STATUS: Record<
  NodeRunStatus,
  { label: string; icon: typeof CheckCircle2Icon; className: string }
> = {
  RUNNING: {
    label: "Running",
    icon: Loader2Icon,
    className: "text-blue-500 animate-spin",
  },
  SUCCESS: {
    label: "Success",
    icon: CheckCircle2Icon,
    className: "text-green-600",
  },
  FAILED: { label: "Failed", icon: XCircleIcon, className: "text-red-500" },
  SKIPPED: {
    label: "Skipped",
    icon: MinusCircleIcon,
    className: "text-muted-foreground",
  },
};

/** A Switch stores the id of the matching case, which says nothing to a reader. */
const describeBranch = ({ nodeType, branch }: NodeRun) => {
  if (!branch) return null;
  const isCase =
    nodeType === "SWITCH" && branch !== "default" && branch !== "error";
  return isCase ? "Matched a case" : `Continued on ${branch}`;
};

const getSummary = (run: NodeRun) => {
  const { status, attempts } = run;
  if (status === "SKIPPED") return "Skipped, on the path not taken";
  // A retry records the results that it kept with zero attempts.
  if (attempts === 0) return "Kept from the failed run";
  return [
    describeBranch(run),
    run.finishedAt && formatDuration(run.startedAt, run.finishedAt),
    attempts > 1 && `${attempts} attempts`,
  ]
    .filter(Boolean)
    .join(" · ");
};

const NodeRunItem = ({ run, index }: { run: NodeRun; index: number }) => {
  // Open a failed node right away: it is what people come to look for.
  const [isOpen, setIsOpen] = useState(run.status === "FAILED");
  const { icon, label } = NODE_CATALOG[run.nodeType];
  const status = STATUS[run.status];
  const hasDetails = run.error !== null || run.output !== null;

  return (
    <motion.li
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.05 }}
      className={cn(
        "rounded-md border bg-card",
        run.status === "SKIPPED" && "border-dashed opacity-60",
      )}
    >
      <button
        type="button"
        disabled={!hasDetails}
        aria-expanded={hasDetails ? isOpen : undefined}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <NodeIcon icon={icon} className="shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{label}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {getSummary(run)}
          </span>
        </span>
        <status.icon
          aria-label={status.label}
          className={cn("size-4 shrink-0", status.className)}
        />
        <ChevronRightIcon
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform",
            isOpen && "rotate-90",
            !hasDetails && "invisible",
          )}
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && hasDetails && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <pre
              className={cn(
                "max-h-80 overflow-auto border-t px-3 py-2.5 font-mono text-xs whitespace-pre-wrap break-words",
                run.error && "text-red-600 dark:text-red-400",
              )}
            >
              {run.error ?? JSON.stringify(run.output, null, 2)}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
};

export const NodeRunList = ({ runs }: { runs: NodeRun[] }) => (
  <ol className="space-y-2">
    {runs.map((run, index) => (
      // The status is in the key so that a node that fails opens by itself.
      <NodeRunItem key={`${run.id}-${run.status}`} run={run} index={index} />
    ))}
  </ol>
);
