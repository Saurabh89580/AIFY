"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Rectangle,
  type RectangleProps,
  XAxis,
  YAxis,
} from "recharts";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDay } from "../lib/format";

interface DailyRuns {
  day: string;
  succeeded: number;
  failed: number;
}

// Blue and red stay apart for people who can't tell green from red.
const chartConfig = {
  succeeded: {
    label: "Successful",
    theme: { light: "#257de0", dark: "#338ced" },
  },
  failed: { label: "Failed", theme: { light: "#ec4647", dark: "#eb6263" } },
} satisfies ChartConfig;

const SEGMENT_GAP = 2;
const ROUNDED_TOP: RectangleProps["radius"] = [4, 4, 0, 0];

type SegmentProps = RectangleProps & { payload?: DailyRuns };

/** The lower segment. It leaves a gap when failed runs are stacked on it. */
const SucceededSegment = ({ payload, ...props }: SegmentProps) => {
  if (!payload?.failed) return <Rectangle {...props} radius={ROUNDED_TOP} />;
  const { y = 0, height = 0 } = props;
  return (
    <Rectangle
      {...props}
      y={y + SEGMENT_GAP}
      height={Math.max(0, height - SEGMENT_GAP)}
    />
  );
};

export const RunsChart = ({ data }: { data: DailyRuns[] }) => {
  return (
    <>
      <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
        <BarChart data={data} accessibilityLayer margin={{ left: 0, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={formatDay}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={16}
          />
          <YAxis
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            width={36}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_, [item]) => formatDay(item.payload.day)}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent />} />
          {/* Animated bars stay empty when the period changes. */}
          <Bar
            dataKey="succeeded"
            stackId="runs"
            fill="var(--color-succeeded)"
            maxBarSize={24}
            isAnimationActive={false}
            shape={<SucceededSegment />}
          />
          <Bar
            dataKey="failed"
            stackId="runs"
            fill="var(--color-failed)"
            maxBarSize={24}
            isAnimationActive={false}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ChartContainer>
      <details className="mt-4 text-sm">
        <summary className="w-fit cursor-pointer text-muted-foreground">
          Show as table
        </summary>
        <Table className="mt-2">
          <TableHeader>
            <TableRow>
              <TableHead>Day</TableHead>
              <TableHead className="text-right">Successful</TableHead>
              <TableHead className="text-right">Failed</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="tabular-nums">
            {data.map(({ day, succeeded, failed }) => (
              <TableRow key={day}>
                <TableCell>{formatDay(day)}</TableCell>
                <TableCell className="text-right">{succeeded}</TableCell>
                <TableCell className="text-right">{failed}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>
    </>
  );
};
