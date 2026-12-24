"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { useUpdateNodeData } from "@/features/editor/hooks/use-update-node-data";
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node";
import { StripeTriggerDialog } from "./dialog";

type StripeTriggerNodeProps = NodeProps<Node<{ credentialId?: string }>>;

export const StripeTriggerNode = memo((props: StripeTriggerNodeProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const updateData = useUpdateNodeData(props.id);
  const { credentialId } = props.data;

  return (
    <>
      <StripeTriggerDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        credentialId={credentialId}
        onCredentialChange={(id) => updateData({ credentialId: id })}
      />
      <BaseExecutionNode
        {...props}
        description={credentialId ? undefined : "Needs a signing secret"}
        onSettings={() => setIsOpen(true)}
      />
    </>
  );
});

StripeTriggerNode.displayName = "StripeTriggerNode";
