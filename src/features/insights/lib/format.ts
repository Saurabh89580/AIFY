import { formatDuration } from "@/features/executions/lib/format-duration";

export const formatMs = (ms: number | null) =>
  ms === null ? "-" : formatDuration(new Date(0), new Date(Math.round(ms)));

/** Share of the finished runs that succeeded. Runs in progress don't count. */
export const formatSuccessRate = (succeeded: number, failed: number) => {
  const finished = succeeded + failed;
  if (finished === 0) return "-";
  const percentage = (succeeded / finished) * 100;
  // Rounding must not hide the last failures.
  const rounded = Math.floor(percentage * 10) / 10;
  return `${rounded}%`;
};

const dayFormat = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** Turns "2026-01-05" into "Jan 5". */
export const formatDay = (day: string) => dayFormat.format(new Date(day));
