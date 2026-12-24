interface VariableListProps {
  variables: { template: string; description: string }[];
}

export const VariableList = ({ variables }: VariableListProps) => (
  <div className="space-y-2 rounded-lg bg-muted p-4">
    <h4 className="text-sm font-medium">Available variables</h4>
    <ul className="space-y-1.5 text-sm text-muted-foreground">
      {variables.map(({ template, description }) => (
        <li key={template}>
          <code className="rounded bg-background px-1 py-0.5">{template}</code>{" "}
          {description}
        </li>
      ))}
    </ul>
  </div>
);
