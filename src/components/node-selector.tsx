"use client";

import { createId } from "@paralleldrive/cuid2";
import { type Node, useReactFlow } from "@xyflow/react";
import { SearchIcon } from "lucide-react";
import { motion, stagger } from "motion/react";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { searchNodes } from "@/features/editor/lib/search-nodes";
import { NODE_CATALOG, NODE_GROUPS } from "@/features/executions/node-catalog";
import { NodeType } from "@/generated/prisma";
import { cn } from "@/lib/utils";
import { NodeIcon } from "./node-icon";
import { Input } from "./ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

const NODE_GAP = 200;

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
        <NodePicker onSelect={handleNodeSelect} />
      </SheetContent>
    </Sheet>
  );
}

function NodePicker({ onSelect }: { onSelect: (type: NodeType) => void }) {
  const [search, setSearch] = useState("");
  const isSearching = search.trim() !== "";
  const matches = isSearching ? searchNodes(search) : [];

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (matches.length > 0) onSelect(matches[0]);
  };

  return (
    <>
      <div className="sticky top-0 z-10 bg-background px-4 py-2">
        <SearchIcon className="absolute top-1/2 left-7 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          autoFocus
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search nodes"
          aria-label="Search nodes"
          className="pl-9"
        />
      </div>
      {isSearching ? (
        <div className="px-4 pb-6">
          {matches.map((type, index) => (
            <NodeOption
              key={type}
              type={type}
              onSelect={onSelect}
              isHighlighted={index === 0}
            />
          ))}
          <output className="block px-3 py-6 text-center text-sm text-muted-foreground empty:hidden">
            {matches.length === 0 && `No nodes match "${search.trim()}".`}
          </output>
        </div>
      ) : (
        <motion.div
          initial="hidden"
          animate="visible"
          transition={{ delayChildren: stagger(0.03) }}
          className="space-y-6 px-4 pb-6"
        >
          {NODE_GROUPS.map(({ title, types }) => (
            <section key={title}>
              <h3 className="mb-1 px-3 text-xs font-medium text-muted-foreground">
                {title}
              </h3>
              {types.map((type) => (
                <NodeOption key={type} type={type} onSelect={onSelect} />
              ))}
            </section>
          ))}
        </motion.div>
      )}
    </>
  );
}

interface NodeOptionProps {
  type: NodeType;
  onSelect: (type: NodeType) => void;
  /** Marks the node that Enter adds. */
  isHighlighted?: boolean;
}

function NodeOption({ type, onSelect, isHighlighted }: NodeOptionProps) {
  const { label, description, icon } = NODE_CATALOG[type];
  return (
    <motion.button
      type="button"
      variants={{
        hidden: { opacity: 0, x: 24 },
        visible: { opacity: 1, x: 0 },
      }}
      whileHover={{ x: 4 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "flex w-full items-center gap-4 rounded-md px-3 py-3 text-left outline-none transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring",
        isHighlighted && "bg-accent/60",
      )}
      onClick={() => onSelect(type)}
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
}
