"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { useUpdateNodeData } from "@/features/editor/hooks/use-update-node-data";
import { BaseExecutionNode } from "../base-execution-node";
import { DiscordDialog, type DiscordFormValues } from "./dialog";

type DiscordNodeProps = NodeProps<Node<Partial<DiscordFormValues>>>;

export const DiscordNode = memo((props: DiscordNodeProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const updateData = useUpdateNodeData(props.id);

  return (
    <>
      <DiscordDialog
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

DiscordNode.displayName = "DiscordNode";
