"use client";

import type { NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { CopyField } from "@/components/copy-field";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BaseExecutionNode } from "@/features/executions/components/base-execution-node";
import { useWebhookUrl } from "../../hooks/use-webhook-url";
import { VariableList } from "../variable-list";

const VARIABLES = [
  {
    template: "{{webhook.body.email}}",
    description: "one field of a JSON or form request",
  },
  { template: "{{webhook.query.source}}", description: "one URL parameter" },
  {
    template: "{{json webhook.body}}",
    description: "the whole body as JSON",
  },
];

export const WebhookTriggerNode = memo((props: NodeProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const url = useWebhookUrl("webhook", isOpen);

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[90svh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Webhook</DialogTitle>
            <DialogDescription>
              Runs this workflow when another app sends a POST request here.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <CopyField label="Webhook URL" value={url} />
            <p className="text-sm text-muted-foreground">
              Keep this URL private: anyone who has it can start the workflow.
              Save the workflow before you use it.
            </p>
            <CopyField
              label="Try it in a terminal"
              value={
                url &&
                `curl -X POST '${url}' -H 'Content-Type: application/json' -d '{"email":"ada@example.com"}'`
              }
            />
            <p className="text-sm text-muted-foreground">
              Requests can be up to 200 KB. If the sender may repeat a request,
              add an Idempotency-Key header, and each key runs the workflow once
              a day.
            </p>
            <VariableList variables={VARIABLES} />
          </div>
        </DialogContent>
      </Dialog>
      <BaseExecutionNode {...props} onSettings={() => setIsOpen(true)} />
    </>
  );
});

WebhookTriggerNode.displayName = "WebhookTriggerNode";
