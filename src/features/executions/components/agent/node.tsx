"use client";

import { useEffect, useRef } from "react";
import { useFormContext } from "react-hook-form";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/components/ui/form";
import { CredentialField } from "@/features/credentials/components/credential-field";
import { AI_PROVIDERS } from "../ai/providers";
import { createNode } from "../create-node";
import { SelectField } from "../select-field";
import {
  type NodeDialogProps,
  SettingsDialog,
  TextField,
  VariableNameField,
} from "../settings-dialog";
import {
  AGENT_TOOLS,
  type AgentSettings,
  type AgentTool,
  agentSchema,
} from "./schema";

const PROVIDER_OPTIONS = Object.entries(AI_PROVIDERS).map(
  ([value, { label }]) => ({ value, label }),
);
const TOOL_OPTIONS = Object.entries(AGENT_TOOLS) as [AgentTool, string][];

const ProviderFields = () => {
  const { watch, setValue } = useFormContext<AgentSettings>();
  const provider = watch("provider");
  const { credentialType, defaultModel } = AI_PROVIDERS[provider];

  // A credential and a model belong to one provider.
  const lastProvider = useRef(provider);
  useEffect(() => {
    if (lastProvider.current === provider) return;
    lastProvider.current = provider;
    setValue("credentialId", "");
    setValue("model", "");
  }, [provider, setValue]);

  return (
    <>
      <SelectField
        name="provider"
        label="AI provider"
        options={PROVIDER_OPTIONS}
      />
      <CredentialField type={credentialType} />
      <TextField
        name="model"
        label="Model (optional)"
        placeholder={defaultModel}
      />
    </>
  );
};

const ToolsField = () => (
  <FormField
    name="tools"
    render={({ field }) => {
      const selected: AgentTool[] = field.value;
      return (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">Tools</legend>
          {TOOL_OPTIONS.map(([tool, label]) => (
            <FormItem key={tool} className="flex items-center gap-2">
              <FormControl>
                <Checkbox
                  checked={selected.includes(tool)}
                  onCheckedChange={(isChecked) =>
                    field.onChange(
                      isChecked
                        ? [...selected, tool]
                        : selected.filter((name) => name !== tool),
                    )
                  }
                />
              </FormControl>
              <FormLabel className="font-normal">{label}</FormLabel>
            </FormItem>
          ))}
        </fieldset>
      );
    }}
  />
);

const AgentDialog = ({ data, ...props }: NodeDialogProps<AgentSettings>) => (
  <SettingsDialog
    {...props}
    title="AI agent"
    description="Works towards a goal step by step, and decides by itself which tools to use."
    schema={agentSchema}
    defaultValues={{
      variableName: data.variableName ?? "",
      provider: data.provider ?? "OPENAI",
      credentialId: data.credentialId ?? "",
      model: data.model ?? "",
      goal: data.goal ?? "",
      tools: data.tools ?? ["fetch_page", "run_code", "current_time"],
      maxSteps: data.maxSteps ?? 5,
    }}
  >
    <VariableNameField example="myAgent" property="text" />
    <ProviderFields />
    <TextField
      name="goal"
      label="Goal"
      placeholder="Read {{webhook.body.url}} and list the three main points."
      multiline
    />
    <ToolsField />
    <TextField
      name="maxSteps"
      label="Most steps"
      type="number"
      description="Every tool call and answer is a step, and costs one request to the AI provider."
    />
  </SettingsDialog>
);

export const AgentNode = createNode<AgentSettings>({
  displayName: "AgentNode",
  Dialog: AgentDialog,
  describe: ({ goal }) => goal || undefined,
});
