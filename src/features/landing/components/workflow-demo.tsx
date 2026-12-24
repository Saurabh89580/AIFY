"use client";

import { CheckIcon, MinusIcon, PlayIcon } from "lucide-react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { NodeIcon } from "@/components/node-icon";
import { Button } from "@/components/ui/button";
import { evaluateCondition } from "@/features/executions/engine/condition";
import { planExecution } from "@/features/executions/engine/graph";
import { runPlan } from "@/features/executions/engine/run-plan";
import { NODE_CATALOG } from "@/features/executions/node-catalog";
import type { NodeType } from "@/generated/prisma";
import { cn } from "@/lib/utils";

const WIDTH = 1000;
const HEIGHT = 400;
const STEP_MS = 750;
const THRESHOLD = 100;

interface DemoNode {
  id: string;
  type: NodeType;
  label: string;
  x: number;
  y: number;
}

const NODES: DemoNode[] = [
  { id: "stripe", type: "STRIPE_TRIGGER", label: "Payment", x: 110, y: 190 },
  {
    id: "if",
    type: "CONDITION",
    label: `Over $${THRESHOLD}?`,
    x: 370,
    y: 190,
  },
  { id: "ai", type: "OPENAI", label: "Write a thank-you", x: 640, y: 90 },
  { id: "slack", type: "SLACK", label: "Tell the team", x: 890, y: 90 },
  { id: "discord", type: "DISCORD", label: "Log the order", x: 640, y: 290 },
];

const EDGES = [
  { source: "stripe", target: "if" },
  { source: "if", target: "ai", sourceHandle: "true" },
  { source: "ai", target: "slack" },
  { source: "if", target: "discord", sourceHandle: "false" },
];

const PLAN = planExecution(NODES, EDGES, ["stripe"]);
const getNode = (id: string) =>
  NODES.find((node) => node.id === id) as DemoNode;

const getPath = (from: DemoNode, to: DemoNode) => {
  const middle = (from.x + to.x) / 2;
  return `M ${from.x} ${from.y} C ${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
};

/** Runs the demo workflow on the app's own engine, without calling any API. */
const runDemo = async (amount: number) => {
  const visited: string[] = [];
  await runPlan({
    plan: PLAN,
    edges: EDGES,
    initialContext: {},
    runNode: async (node) => {
      visited.push(node.id);
      if (node.type !== "CONDITION") return {};
      const isLarge = evaluateCondition(
        String(amount),
        "greater_than",
        String(THRESHOLD),
      );
      return { branch: String(isLarge) };
    },
  });
  return visited;
};

type Status = "idle" | "running" | "done" | "skipped";

export const WorkflowDemo = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, amount: 0.4 });
  const reducedMotion = useReducedMotion();
  const [amount, setAmount] = useState<number | null>(null);
  const [visited, setVisited] = useState<string[]>([]);
  /** How many of the visited nodes have finished. */
  const [finished, setFinished] = useState(0);

  const isRunning = visited.length > 0 && finished < visited.length;

  const start = async (value: number) => {
    const nodeIds = await runDemo(value);
    setAmount(value);
    setVisited(nodeIds);
    setFinished(reducedMotion ? nodeIds.length : 0);
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: plays once when it scrolls into view
  useEffect(() => {
    if (isInView) start(240);
  }, [isInView]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => setFinished(finished + 1), STEP_MS);
    return () => clearTimeout(timer);
  }, [isRunning, finished]);

  const getStatus = (id: string): Status => {
    const index = visited.indexOf(id);
    if (index === -1) {
      return visited.length > 0 && !isRunning ? "skipped" : "idle";
    }
    if (index < finished) return "done";
    return index === finished ? "running" : "idle";
  };

  return (
    <div
      ref={ref}
      className="overflow-hidden rounded-xl border bg-card shadow-2xl"
    >
      <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <p className="mr-auto text-sm font-medium">
          New payment{" "}
          <span className="font-normal text-muted-foreground">
            (a demo that sends nothing)
          </span>
        </p>
        {[240, 35].map((value) => (
          <Button
            key={value}
            size="sm"
            variant={amount === value ? "default" : "outline"}
            disabled={isRunning}
            onClick={() => start(value)}
          >
            <PlayIcon className="size-3.5" />
            Run with ${value}
          </Button>
        ))}
      </div>

      <div className="canvas-dots relative aspect-[5/3] bg-background sm:aspect-[5/2]">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
          aria-hidden="true"
        >
          {EDGES.map(({ source, target }) => {
            const path = getPath(getNode(source), getNode(target));
            const isTaken = ["running", "done"].includes(getStatus(target));
            return (
              <g
                key={target}
                fill="none"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
              >
                <path
                  d={path}
                  className="stroke-border"
                  vectorEffect="non-scaling-stroke"
                />
                <motion.path
                  d={path}
                  className="stroke-primary"
                  vectorEffect="non-scaling-stroke"
                  initial={false}
                  animate={{
                    pathLength: isTaken ? 1 : 0,
                    opacity: isTaken ? 1 : 0,
                  }}
                  transition={{ duration: isTaken ? 0.5 : 0 }}
                />
              </g>
            );
          })}
        </svg>

        {NODES.map((node) => {
          const status = getStatus(node.id);
          return (
            <div
              key={node.id}
              className="absolute -translate-x-1/2 -translate-y-6 sm:-translate-y-7"
              style={{
                left: `${(node.x / WIDTH) * 100}%`,
                top: `${(node.y / HEIGHT) * 100}%`,
              }}
            >
              <motion.div
                animate={{
                  scale: status === "running" ? 1.12 : 1,
                }}
                transition={{ type: "spring", stiffness: 400, damping: 18 }}
                className="flex w-20 flex-col items-center gap-1.5 sm:w-36"
              >
                <div
                  className={cn(
                    "relative flex size-12 items-center justify-center rounded-lg border-2 bg-card transition-colors sm:size-14",
                    node.id === "stripe" && "rounded-l-2xl",
                    status === "running" && "border-primary",
                    status === "done" && "border-green-600",
                    status === "skipped" && "border-dashed",
                  )}
                >
                  <NodeIcon
                    icon={NODE_CATALOG[node.type].icon}
                    className={status === "skipped" ? "opacity-35" : undefined}
                  />
                  {(status === "done" || status === "skipped") && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className={cn(
                        "absolute -top-2 -right-2 rounded-full p-0.5 text-white",
                        status === "done"
                          ? "bg-green-600"
                          : "bg-muted-foreground",
                      )}
                    >
                      {status === "done" ? (
                        <CheckIcon className="size-3" />
                      ) : (
                        <MinusIcon className="size-3" />
                      )}
                    </motion.span>
                  )}
                </div>
                <span
                  className={cn(
                    "text-center text-[11px] leading-tight font-medium sm:text-xs",
                    status === "skipped" && "text-muted-foreground",
                  )}
                >
                  {node.label}
                </span>
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
