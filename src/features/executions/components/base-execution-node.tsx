"use client";

import {
  type Edge,
  type NodeProps,
  Position,
  useReactFlow,
  useUpdateNodeInternals,
} from "@xyflow/react";
import { ShieldAlertIcon } from "lucide-react";
import { motion } from "motion/react";
import { memo, useEffect } from "react";
import { NodeIcon } from "@/components/node-icon";
import { BaseHandle } from "@/components/react-flow/base-handle";
import { BaseNode, BaseNodeContent } from "@/components/react-flow/base-node";
import { NodeStatusIndicator } from "@/components/react-flow/node-status-indicator";
import { Button } from "@/components/ui/button";
import { WorkflowNode } from "@/components/workflows-node";
import type { NodeType } from "@/generated/prisma";
import { cn } from "@/lib/utils";
import { ERROR_OUTPUT } from "../engine/run-plan";
import { useNodeStatus } from "../hooks/use-node-status";
import { NODE_CATALOG, TRIGGER_TYPES } from "../node-catalog";

export interface NodeOutput {
  id: string;
  /** Shown next to the output. Left out when there is only one. */
  label?: string;
}

const SINGLE_OUTPUT: NodeOutput[] = [{ id: "source-1" }];
const OUTPUT_SPACING = 22;

interface BaseExecutionNodeProps extends NodeProps {
  description?: string;
  /** For nodes that continue on one of several outputs. */
  outputs?: NodeOutput[];
  onSettings: () => void;
}

export const BaseExecutionNode = memo(
  ({
    id,
    type,
    data,
    description,
    outputs = SINGLE_OUTPUT,
    onSettings,
  }: BaseExecutionNodeProps) => {
    const { deleteElements, getEdges, setEdges, updateNodeData } =
      useReactFlow();
    const updateNodeInternals = useUpdateNodeInternals();
    const status = useNodeStatus(id);
    const { icon, label } = NODE_CATALOG[type as NodeType];
    const isTrigger = TRIGGER_TYPES.includes(type as NodeType);
    const shape = isTrigger ? "rounded-l-2xl" : undefined;
    const hasErrorOutput = !isTrigger && data.onError === "branch";
    const allOutputs = hasErrorOutput
      ? [...outputs, { id: ERROR_OUTPUT, label: "error" }]
      : outputs;

    const outputIds = allOutputs.map((output) => output.id).join();
    const hasNamedOutputs = outputs !== SINGLE_OUTPUT;
    // Handles changed: measure them again, and drop connections that left from
    // an output that is gone.
    useEffect(() => {
      updateNodeInternals(id);
      const ids = outputIds.split(",");
      const isOrphaned = (edge: Edge) =>
        edge.source === id &&
        !ids.includes(edge.sourceHandle ?? "") &&
        // Older workflows have other names for a single output.
        (hasNamedOutputs || edge.sourceHandle === ERROR_OUTPUT);
      if (getEdges().some(isOrphaned)) {
        setEdges((edges) => edges.filter((edge) => !isOrphaned(edge)));
      }
    }, [
      id,
      outputIds,
      hasNamedOutputs,
      getEdges,
      setEdges,
      updateNodeInternals,
    ]);

    return (
      <WorkflowNode
        name={label}
        description={description}
        onDelete={() => deleteElements({ nodes: [{ id }] })}
        onSettings={onSettings}
        actions={
          !isTrigger && (
            <Button
              size="sm"
              variant="ghost"
              aria-pressed={hasErrorOutput}
              aria-label="Continue on an error output when this node fails"
              title="Continue on an error output when this node fails"
              className={hasErrorOutput ? "text-red-500" : undefined}
              onClick={() =>
                updateNodeData(id, {
                  onError: hasErrorOutput ? undefined : "branch",
                })
              }
            >
              <ShieldAlertIcon className="size-4" />
            </Button>
          )
        }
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
              <BaseNodeContent
                className="justify-center p-4"
                style={
                  allOutputs.length > 1
                    ? { minHeight: (allOutputs.length + 1) * OUTPUT_SPACING }
                    : undefined
                }
              >
                <NodeIcon icon={icon} />
                {!isTrigger && (
                  <BaseHandle
                    id="target-1"
                    type="target"
                    position={Position.Left}
                  />
                )}
                {allOutputs.map(({ id: outputId, label }, index) => (
                  <BaseHandle
                    key={outputId}
                    id={outputId}
                    type="source"
                    position={Position.Right}
                    style={{
                      top: `${((index + 1) / (allOutputs.length + 1)) * 100}%`,
                    }}
                  >
                    {label && (
                      <span
                        className={cn(
                          "pointer-events-none absolute left-4 -top-3.5 max-w-24 truncate text-[10px] leading-none text-muted-foreground",
                          outputId === ERROR_OUTPUT && "text-red-500",
                        )}
                      >
                        {label}
                      </span>
                    )}
                  </BaseHandle>
                ))}
              </BaseNodeContent>
            </BaseNode>
          </NodeStatusIndicator>
        </motion.div>
      </WorkflowNode>
    );
  },
);

BaseExecutionNode.displayName = "BaseExecutionNode";
