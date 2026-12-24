"use client";

import type { NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node";
import { GoogleFormTriggerDialog } from "./dialog";

export const GoogleFormTriggerNode = memo((props: NodeProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <GoogleFormTriggerDialog open={isOpen} onOpenChange={setIsOpen} />
      <BaseExecutionNode {...props} onSettings={() => setIsOpen(true)} />
    </>
  );
});

GoogleFormTriggerNode.displayName = "GoogleFormTriggerNode";
