"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { useUpdateNodeData } from "@/features/editor/hooks/use-update-node-data";
import { CONDITION_OPERATORS } from "../../engine/condition";
import { BaseExecutionNode, type NodeOutput } from "../base-execution-node";
import { ConditionDialog, type ConditionFormValues } from "./dialog";

type ConditionNodeProps = NodeProps<Node<Partial<ConditionFormValues>>>;

const OUTPUTS: NodeOutput[] = [
  { id: "true", label: "true" },
  { id: "false", label: "false" },
];

const describeCondition = ({
  left,
  operator,
  right,
}: Partial<ConditionFormValues>) =>
  left && operator
    ? `${left} ${CONDITION_OPERATORS[operator]} ${right ?? ""}`
    : "Not configured";

export const ConditionNode = memo((props: ConditionNodeProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const updateData = useUpdateNodeData(props.id);

  return (
    <>
      <ConditionDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        onSubmit={updateData}
        defaultValues={props.data}
      />
      <BaseExecutionNode
        {...props}
        description={describeCondition(props.data)}
        onSettings={() => setIsOpen(true)}
        outputs={OUTPUTS}
      />
    </>
  );
});

ConditionNode.displayName = "ConditionNode";
