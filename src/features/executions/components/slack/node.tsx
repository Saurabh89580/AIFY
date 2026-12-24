"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { useUpdateNodeData } from "@/features/editor/hooks/use-update-node-data";
import { BaseExecutionNode } from "../base-execution-node";
import { SlackDialog, type SlackFormValues } from "./dialog";

type SlackNodeProps = NodeProps<Node<Partial<SlackFormValues>>>;

export const SlackNode = memo((props: SlackNodeProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const updateData = useUpdateNodeData(props.id);

  return (
    <>
      <SlackDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        onSubmit={updateData}
        defaultValues={props.data}
      />
      <BaseExecutionNode
        {...props}
        description={props.data.content || "Not configured"}
        onSettings={() => setIsOpen(true)}
      />
    </>
  );
});

SlackNode.displayName = "SlackNode";
