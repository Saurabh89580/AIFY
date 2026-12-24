import z from "zod";

export const FREQUENCIES = {
  quarter_hour: "Every 15 minutes",
  hourly: "Every hour",
  daily: "Every day",
  weekly: "Every week",
} as const;
export type Frequency = keyof typeof FREQUENCIES;

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const isTimeZone = (timeZone: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
};

export const scheduleSchema = z.object({
  frequency: z.enum(Object.keys(FREQUENCIES) as [Frequency, ...Frequency[]]),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):(00|15|30|45)$/, "Choose a time from the list"),
  weekday: z.enum(WEEKDAYS),
  timeZone: z.string().refine(isTimeZone, "Unknown time zone"),
});
export type ScheduleSettings = z.infer<typeof scheduleSchema>;

const SLOT_MS = 15 * 60_000;
const EARLY_MS = 60_000;

/** Start of the quarter hour that a check belongs to, even if it's a bit early. */
export const getSlot = (timestamp: number) =>
  new Date(Math.floor((timestamp + EARLY_MS) / SLOT_MS) * SLOT_MS);

/** Whether a schedule fires in the quarter hour that starts at `slot`. */
export const isScheduleDue = (
  { frequency, time, weekday, timeZone }: ScheduleSettings,
  slot: Date,
) => {
  if (frequency === "quarter_hour") return true;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(slot);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;

  if (frequency === "hourly") return read("minute") === "00";
  return (
    `${read("hour")}:${read("minute")}` === time &&
    (frequency === "daily" || read("weekday") === weekday)
  );
};
