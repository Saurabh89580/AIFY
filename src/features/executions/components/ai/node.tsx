"use client";

import type { Node, NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { useUpdateNodeData } from "@/features/editor/hooks/use-update-node-data";
import { BaseExecutionNode } from "../base-execution-node";
import { AiDialog, type AiFormValues } from "./dialog";
import { AI_PROVIDERS, type AiProviderId } from "./providers";

type AiNodeProps = NodeProps<Node<Partial<AiFormValues>>>;

const createAiNode = (providerId: AiProviderId) => {
  const { defaultModel, label } = AI_PROVIDERS[providerId];

  const AiNode = memo((props: AiNodeProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const updateData = useUpdateNodeData(props.id);
    const { model, userPrompt } = props.data;

    return (
      <>
        <AiDialog
          providerId={providerId}
          open={isOpen}
          onOpenChange={setIsOpen}
          onSubmit={updateData}
          defaultValues={props.data}
        />
        <BaseExecutionNode
          {...props}
          description={
            userPrompt
              ? `${model || defaultModel}: ${userPrompt}`
              : "Not configured"
          }
          onSettings={() => setIsOpen(true)}
        />
      </>
    );
  });
  AiNode.displayName = `${label}Node`;
  return AiNode;
};

export const OpenAiNode = createAiNode("OPENAI");
export const AnthropicNode = createAiNode("ANTHROPIC");
export const GeminiNode = createAiNode("GEMINI");
