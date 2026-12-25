"use client";

import { EntityContainer, EntityHeader } from "@/components/entity-components";
import { NodeIcon } from "@/components/node-icon";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NODE_CATALOG } from "@/features/executions/node-catalog";
import { useCreateFromTemplate } from "@/features/workflows/hooks/use-workflow-library";
import { TEMPLATES, type WorkflowTemplate } from "../templates";

const TemplateNodes = ({ graph }: Pick<WorkflowTemplate, "graph">) => (
  <ul aria-label="Nodes" className="flex flex-wrap gap-2">
    {graph.nodes.map(({ id, type }) => {
      const { icon, label } = NODE_CATALOG[type];
      return (
        <li
          key={id}
          title={label}
          className="flex size-9 items-center justify-center rounded-md border bg-background"
        >
          <NodeIcon icon={icon} />
          <span className="sr-only">{label}</span>
        </li>
      );
    })}
  </ul>
);

interface TemplateCardProps {
  template: WorkflowTemplate;
  disabled: boolean;
  isCreating: boolean;
  onUse: () => void;
}

const TemplateCard = ({
  template: { title, description, graph },
  disabled,
  isCreating,
  onUse,
}: TemplateCardProps) => (
  <Card className="h-full shadow-none">
    <CardHeader>
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent className="mt-auto">
      <TemplateNodes graph={graph} />
    </CardContent>
    <CardFooter>
      <Button
        size="sm"
        variant="outline"
        disabled={disabled}
        aria-label={`Use template: ${title}`}
        onClick={onUse}
      >
        {isCreating ? "Creating..." : "Use template"}
      </Button>
    </CardFooter>
  </Card>
);

export const TemplateGallery = () => {
  const { mutate, isPending, isSuccess, variables } = useCreateFromTemplate();
  // Stays busy after success, until the editor has opened.
  const isBusy = isPending || isSuccess;

  return (
    <EntityContainer
      header={
        <EntityHeader
          title="Templates"
          description="Start from a working example, then add your own accounts."
        />
      }
    >
      <ul className="grid gap-4 pb-6 sm:grid-cols-2 xl:grid-cols-3">
        {TEMPLATES.map((template) => (
          <li key={template.id}>
            <TemplateCard
              template={template}
              disabled={isBusy}
              isCreating={isBusy && variables?.templateId === template.id}
              onUse={() => mutate({ templateId: template.id })}
            />
          </li>
        ))}
      </ul>
    </EntityContainer>
  );
};
