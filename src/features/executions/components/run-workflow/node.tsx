"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useFormContext } from "react-hook-form";
import { PAGINATION } from "@/configs/constants";
import { useTRPC } from "@/trpc/client";
import { createNode } from "../create-node";
import { SelectField } from "../select-field";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";
import {
  RUN_MODES,
  type RunWorkflowSettings,
  runWorkflowSchema,
} from "./schema";

const MODE_OPTIONS = Object.entries(RUN_MODES).map(([value, label]) => ({
  value,
  label,
}));

const Fields = () => {
  const { workflowId } = useParams<{ workflowId: string }>();
  const trpc = useTRPC();
  const { data } = useQuery(
    trpc.workflows.getMany.queryOptions({ pageSize: PAGINATION.MAX_PAGE_SIZE }),
  );
  const isList = useFormContext<RunWorkflowSettings>().watch("mode") === "each";

  return (
    <>
      <VariableNameField
        example="myRun"
        property={isList ? "results" : "result"}
      />
      <SelectField
        name="workflowId"
        label="Workflow (starts at its manual trigger)"
        options={(data?.items ?? [])
          .filter(({ id }) => id !== workflowId)
          .map(({ id, name }) => ({ value: id, label: name }))}
      />
      <SelectField name="mode" label="Run it" options={MODE_OPTIONS} />
      <TextField
        name="input"
        label={isList ? "List" : "Input"}
        placeholder={isList ? "{{json feed.items}}" : "{{json order}}"}
        description={
          isList
            ? "Up to 50 items. The workflow reads its item as {{input}}."
            : "The workflow reads this as {{input}}."
        }
        multiline
      />
    </>
  );
};

const RunWorkflowDialog = ({
  data,
  ...props
}: NodeDialogProps<RunWorkflowSettings>) => (
  <SettingsDialog
    {...props}
    title="Run workflow"
    description="Runs another of your workflows and waits for its result."
    schema={runWorkflowSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      workflowId: data.workflowId ?? "",
      mode: data.mode ?? "once",
      input: data.input ?? "",
    }}
  >
    <Fields />
  </SettingsDialog>
);

export const RunWorkflowNode = createNode<RunWorkflowSettings>({
  displayName: "RunWorkflowNode",
  Dialog: RunWorkflowDialog,
  describe: ({ variableName, mode }) =>
    variableName && mode
      ? `${variableName}: ${mode === "each" ? "for every item" : "once"}`
      : undefined,
});
