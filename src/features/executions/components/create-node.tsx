"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { type ComponentType, memo, useState } from "react";
import { useUpdateNodeData } from "@/features/editor/hooks/use-update-node-data";
import { BaseExecutionNode, type NodeOutput } from "./base-execution-node";
import type { NodeDialogProps } from "./settings-dialog";

interface NodeOptions<T> {
  displayName: string;
  Dialog: ComponentType<NodeDialogProps<T>>;
  /** Text under the node. Undefined while the node isn't set up yet. */
  describe: (data: Partial<T>) => string | undefined;
  /** For nodes that continue on one of several outputs. */
  getOutputs?: (data: Partial<T>) => NodeOutput[];
}

/** Canvas node whose settings are edited in a dialog. */
export const createNode = <T extends Record<string, unknown>>({
  displayName,
  Dialog,
  describe,
  getOutputs,
}: NodeOptions<T>) => {
  const ConfigurableNode = memo((props: NodeProps<Node<Partial<T>>>) => {
    const [isOpen, setIsOpen] = useState(false);
    const updateData = useUpdateNodeData(props.id);

    return (
      <>
        <Dialog
          open={isOpen}
          onOpenChange={setIsOpen}
          data={props.data}
          onSubmit={updateData}
        />
        <BaseExecutionNode
          {...props}
          description={describe(props.data) ?? "Not configured"}
          outputs={getOutputs?.(props.data)}
          onSettings={() => setIsOpen(true)}
        />
      </>
    );
  });
  ConfigurableNode.displayName = displayName;
  return ConfigurableNode;
};
