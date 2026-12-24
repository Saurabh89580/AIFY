"use client";

import type { NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node";
import { ManualTriggerDialog } from "./dialog";

export const ManualTriggerNode = memo((props: NodeProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <ManualTriggerDialog open={isOpen} onOpenChange={setIsOpen} />
      <BaseExecutionNode {...props} onSettings={() => setIsOpen(true)} />
    </>
  );
});

ManualTriggerNode.displayName = "ManualTriggerNode";
