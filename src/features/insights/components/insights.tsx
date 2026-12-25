"use client";
import {
  EmptyView,
  EntityContainer,
  EntityHeader,
  ErrorView,
  LoadingView,
} from "@/components/entity-components";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";
import { useInsights, useInsightsParams } from "../hooks/use-insights";
import { formatMs, formatSuccessRate } from "../lib/format";
import { PERIODS } from "../params";
import { FailingNodesTable, NodeTypesTable } from "./node-tables";
import { RunsChart } from "./runs-chart";

const PeriodPicker = () => {
  const [{ days }, setParams] = useInsightsParams();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      aria-label="Period"
      value={String(days)}
      onValueChange={(value) => {
        const period = PERIODS.find((option) => String(option) === value);
        if (period) setParams({ days: period });
      }}
    >
      {PERIODS.map((period) => (
        <ToggleGroupItem key={period} value={String(period)}>
          {period} days
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
};

const StatTile = ({ label, value }: { label: string; value: string }) => (
  <Card className="gap-1 px-4 py-4 shadow-none">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="text-2xl font-semibold">{value}</dd>
  </Card>
);

interface SectionProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

const Section = ({ title, description, children }: SectionProps) => (
  <Card className="min-w-0 shadow-none">
    <CardHeader>
      <CardTitle>
        <h2>{title}</h2>
      </CardTitle>
      <CardDescription>{description}</CardDescription>
    </CardHeader>
    <CardContent>{children}</CardContent>
  </Card>
);

const InsightsContent = () => {
  const [{ days }] = useInsightsParams();
  const { data, isError, isPlaceholderData } = useInsights();

  if (isError) return <ErrorView message="Error loading insights" />;
  if (!data) return <LoadingView message="Loading insights" />;

  const { summary, daily, failingNodes, nodeTypes } = data;
  if (summary.total === 0) {
    return (
      <div className="mx-auto flex max-w-sm flex-1 items-center">
        <EmptyView
          message={`No runs in the last ${days} days. Run a workflow to see how often it succeeds and how long it takes.`}
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-4 pb-6 transition-opacity",
        isPlaceholderData && "opacity-60",
      )}
    >
      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Runs" value={summary.total.toLocaleString("en")} />
        <StatTile
          label="Success rate"
          value={formatSuccessRate(summary.succeeded, summary.failed)}
        />
        <StatTile label="Median duration" value={formatMs(summary.medianMs)} />
        <StatTile label="95th percentile" value={formatMs(summary.p95Ms)} />
      </dl>
      <Section
        title="Runs per day"
        description="Finished runs, by the day they started."
      >
        <RunsChart data={daily} />
      </Section>
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Most failures" description="Nodes that failed most.">
          <FailingNodesTable nodes={failingNodes} />
        </Section>
        <Section
          title="Slowest node types"
          description="Average duration, without Wait nodes."
        >
          <NodeTypesTable types={nodeTypes} />
        </Section>
      </div>
    </div>
  );
};

export const Insights = () => (
  <EntityContainer
    header={
      <div className="flex flex-wrap items-center justify-between gap-4">
        <EntityHeader
          title="Insights"
          description="How your workflows have been running."
        />
        <PeriodPicker />
      </div>
    }
  >
    <InsightsContent />
  </EntityContainer>
);
