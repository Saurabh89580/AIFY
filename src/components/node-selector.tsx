"use client";

import { createId } from "@paralleldrive/cuid2";
import { type Node, useReactFlow } from "@xyflow/react";
import { motion, stagger } from "motion/react";
import { useCallback } from "react";
import { toast } from "sonner";
import {
  ACTION_TYPES,
  NODE_CATALOG,
  TRIGGER_TYPES,
} from "@/features/executions/node-catalog";
import { NodeType } from "@/generated/prisma";
import { NodeIcon } from "./node-icon";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

const NODE_GAP = 200;

const GROUPS = [
  { title: "Triggers", types: TRIGGER_TYPES },
  { title: "Actions", types: ACTION_TYPES },
];

interface NodeSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function NodeSelector({
  open,
  onOpenChange,
  children,
}: NodeSelectorProps) {
  const { setNodes, getNodes, fitView } = useReactFlow();
  const handleNodeSelect = useCallback(
    (type: NodeType) => {
      if (type === NodeType.MANUAL_TRIGGER) {
        const nodes = getNodes();
        const hasManualTrigger = nodes.some(
          (node) => node.type === NodeType.MANUAL_TRIGGER,
        );
        if (hasManualTrigger) {
          toast.error("A workflow can only have one manual trigger.");
          return;
        }
      }
      const placed = getNodes().filter(
        (node) => node.type !== NodeType.INITIAL,
      );
      const last = placed.reduce<Node | undefined>(
        (rightmost, node) =>
          !rightmost || node.position.x > rightmost.position.x
            ? node
            : rightmost,
        undefined,
      );
      const newNode: Node = {
        id: createId(),
        type,
        position: last
          ? { x: last.position.x + NODE_GAP, y: last.position.y }
          : { x: 0, y: 0 },
        data: {},
      };
      setNodes([...placed, newNode]);
      // Wait until the new node has been measured.
      setTimeout(() => fitView({ duration: 400, maxZoom: 1.25 }), 50);
      onOpenChange(false);
    },
    [setNodes, getNodes, fitView, onOpenChange],
  );
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader className="pb-0">
          <SheetTitle>Add a node</SheetTitle>
          <SheetDescription>
            Start with a trigger, then connect the steps to run.
          </SheetDescription>
        </SheetHeader>
        <motion.div
          initial="hidden"
          animate="visible"
          transition={{ delayChildren: stagger(0.03) }}
          className="space-y-6 px-4 pb-6"
        >
          {GROUPS.map(({ title, types }) => (
            <section key={title}>
              <h3 className="mb-1 px-3 text-xs font-medium text-muted-foreground">
                {title}
              </h3>
              {types.map((type) => {
                const { label, description, icon } = NODE_CATALOG[type];
                return (
                  <motion.button
                    key={type}
                    type="button"
                    variants={{
                      hidden: { opacity: 0, x: 24 },
                      visible: { opacity: 1, x: 0 },
                    }}
                    whileHover={{ x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex w-full items-center gap-4 rounded-md px-3 py-3 text-left outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => handleNodeSelect(type)}
                  >
                    <NodeIcon icon={icon} className="shrink-0" />
                    <span>
                      <span className="block text-sm font-medium">{label}</span>
                      <span className="block text-xs text-muted-foreground">
                        {description}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </section>
          ))}
        </motion.div>
      </SheetContent>
    </Sheet>
  );
}
