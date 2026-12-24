"use client";

import {
  type NodeProps,
  Position,
  useReactFlow,
  useUpdateNodeInternals,
} from "@xyflow/react";
import { motion } from "motion/react";
import { memo } from "react";
import { NodeIcon } from "@/components/node-icon";
import { BaseHandle } from "@/components/react-flow/base-handle";
import { BaseNode, BaseNodeContent } from "@/components/react-flow/base-node";
import { NodeStatusIndicator } from "@/components/react-flow/node-status-indicator";
import { WorkflowNode } from "@/components/workflows-node";
import type { NodeType } from "@/generated/prisma";
import { cn } from "@/lib/utils";
import { useNodeStatus } from "../hooks/use-node-status";
import { NODE_CATALOG, TRIGGER_TYPES } from "../node-catalog";

const BRANCHES = [
  { id: "true", label: "true", top: "30%" },
  { id: "false", label: "false", top: "70%" },
];

interface BaseExecutionNodeProps extends NodeProps {
  description?: string;
  /** Gives the node a true and a false output instead of a single one. */
  hasBranches?: boolean;
  onSettings: () => void;
}

export const BaseExecutionNode = memo(
  ({
    id,
    type,
    description,
    hasBranches,
    onSettings,
  }: BaseExecutionNodeProps) => {
    const { deleteElements } = useReactFlow();
    const updateNodeInternals = useUpdateNodeInternals();
    const status = useNodeStatus(id);
    const { icon, label } = NODE_CATALOG[type as NodeType];
    const isTrigger = TRIGGER_TYPES.includes(type as NodeType);
    const shape = isTrigger ? "rounded-l-2xl" : undefined;

    return (
      <WorkflowNode
        name={label}
        description={description}
        onDelete={() => deleteElements({ nodes: [{ id }] })}
        onSettings={onSettings}
      >
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 24 }}
          // The outputs were first measured while the node was still small.
          onAnimationComplete={() => updateNodeInternals(id)}
        >
          <NodeStatusIndicator
            status={status}
            variant="border"
            className={shape}
          >
            <BaseNode
              status={status}
              onDoubleClick={onSettings}
              className={shape}
            >
              <BaseNodeContent className={cn("p-4", hasBranches && "py-6")}>
                <NodeIcon icon={icon} />
                {!isTrigger && (
                  <BaseHandle
                    id="target-1"
                    type="target"
                    position={Position.Left}
                  />
                )}
                {hasBranches ? (
                  BRANCHES.map((branch) => (
                    <BaseHandle
                      key={branch.id}
                      id={branch.id}
                      type="source"
                      position={Position.Right}
                      style={{ top: branch.top }}
                    >
                      <span className="pointer-events-none absolute left-4 -top-3.5 text-[10px] leading-none text-muted-foreground">
                        {branch.label}
                      </span>
                    </BaseHandle>
                  ))
                ) : (
                  <BaseHandle
                    id="source-1"
                    type="source"
                    position={Position.Right}
                  />
                )}
              </BaseNodeContent>
            </BaseNode>
          </NodeStatusIndicator>
        </motion.div>
      </WorkflowNode>
    );
  },
);

BaseExecutionNode.displayName = "BaseExecutionNode";
