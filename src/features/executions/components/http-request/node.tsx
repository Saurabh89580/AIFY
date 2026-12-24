"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { useUpdateNodeData } from "@/features/editor/hooks/use-update-node-data";
import { BaseExecutionNode } from "../base-execution-node";
import { HttpRequestDialog, type HttpRequestFormValues } from "./dialog";

type HttpRequestNodeProps = NodeProps<Node<Partial<HttpRequestFormValues>>>;

export const HttpRequestNode = memo((props: HttpRequestNodeProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const updateData = useUpdateNodeData(props.id);

  return (
    <>
      <HttpRequestDialog
        open={isOpen}
        onOpenChange={setIsOpen}
        onSubmit={updateData}
        defaultValues={props.data}
      />
      <BaseExecutionNode
        {...props}
        description={
          props.data.endpoint
            ? `${props.data.method ?? "GET"} ${props.data.endpoint}`
            : "Not configured"
        }
        onSettings={() => setIsOpen(true)}
      />
    </>
  );
});

HttpRequestNode.displayName = "HttpRequestNode";
