"use client";

import { useQuery } from "@tanstack/react-query";
import { CopyIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { CopyField, copyText } from "@/components/copy-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAppUrl } from "@/lib/app-url";
import { useTRPC } from "@/trpc/client";
import { VariableList } from "../variable-list";
import { generateGoogleFormScript } from "./utils";

const VARIABLES = [
  {
    template: "{{googleForm.respondentEmail}}",
    description: "respondent's email",
  },
  {
    template: "{{googleForm.responses.[Question name]}}",
    description: "one answer",
  },
  {
    template: "{{json googleForm.responses}}",
    description: "all answers as JSON",
  },
];

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const GoogleFormTriggerDialog = ({ open, onOpenChange }: Props) => {
  const { workflowId } = useParams<{ workflowId: string }>();
  const trpc = useTRPC();
  const { data: token } = useQuery(
    trpc.workflows.getFormToken.queryOptions(
      { id: workflowId },
      { enabled: open },
    ),
  );
  const webhookUrl =
    token &&
    `${getAppUrl()}/api/webhooks/google-form?workflowId=${workflowId}&token=${token}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Google Form</DialogTitle>
          <DialogDescription>
            Runs this workflow when your form is submitted.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <CopyField label="Webhook URL" value={webhookUrl} />
          <p className="text-sm text-muted-foreground">
            Keep this URL private: anyone who has it can start the workflow.
          </p>
          <div className="space-y-3 rounded-lg bg-muted p-4">
            <h4 className="text-sm font-medium">Setup</h4>
            <ol className="list-inside list-decimal space-y-1 text-sm text-muted-foreground">
              <li>In your form, open the three-dot menu → Apps Script.</li>
              <li>Paste the script below. It already has the webhook URL.</li>
              <li>Save it, then open Triggers → Add trigger.</li>
              <li>Choose From form → On form submit, and save.</li>
            </ol>
            <Button
              type="button"
              variant="outline"
              disabled={!webhookUrl}
              onClick={() =>
                webhookUrl &&
                copyText(generateGoogleFormScript(webhookUrl), "Script")
              }
            >
              <CopyIcon className="size-4" />
              Copy Google Apps Script
            </Button>
          </div>
          <VariableList variables={VARIABLES} />
        </div>
      </DialogContent>
    </Dialog>
  );
};
