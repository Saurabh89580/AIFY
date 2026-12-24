import { describe, expect, it } from "vitest";
import {
  getSlot,
  isScheduleDue,
  type ScheduleSettings,
  scheduleSchema,
} from "@/features/triggers/lib/schedule";

const settings: ScheduleSettings = {
  frequency: "daily",
  time: "09:00",
  weekday: "Monday",
  timeZone: "Asia/Kolkata",
};
const isDue = (change: Partial<ScheduleSettings>, slot: string) =>
  isScheduleDue({ ...settings, ...change }, new Date(slot));

describe("getSlot", () => {
  it("belongs to the quarter hour that started, or is about to", () => {
    const slotOf = (time: string) => getSlot(Date.parse(time)).toISOString();
    expect(slotOf("2027-01-04T09:14:58Z")).toBe("2027-01-04T09:15:00.000Z");
    expect(slotOf("2027-01-04T09:15:03Z")).toBe("2027-01-04T09:15:00.000Z");
    expect(slotOf("2027-01-04T09:27:00Z")).toBe("2027-01-04T09:15:00.000Z");
  });
});

describe("isScheduleDue", () => {
  it("compares in the schedule's own time zone", () => {
    expect(isDue({}, "2027-01-04T03:30:00Z")).toBe(true);
    expect(isDue({}, "2027-01-04T09:00:00Z")).toBe(false);
  });

  it("follows daylight saving time", () => {
    const newYork = { timeZone: "America/New_York" };
    expect(isDue(newYork, "2027-01-04T14:00:00Z")).toBe(true);
    expect(isDue(newYork, "2027-07-05T13:00:00Z")).toBe(true);
  });

  it("reads midnight as 00:00", () => {
    expect(
      isDue({ time: "00:00", timeZone: "UTC" }, "2027-01-04T00:00:00Z"),
    ).toBe(true);
  });

  it("uses the local weekday", () => {
    // Monday 01:00 in Kolkata is still Sunday in UTC.
    const weekly = { frequency: "weekly", time: "01:00" } as const;
    expect(isDue(weekly, "2027-01-03T19:30:00Z")).toBe(true);
    expect(isDue(weekly, "2027-01-04T19:30:00Z")).toBe(false);
  });

  it("runs hourly on the local hour, and every quarter hour", () => {
    expect(isDue({ frequency: "hourly" }, "2027-01-04T03:30:00Z")).toBe(true);
    expect(isDue({ frequency: "hourly" }, "2027-01-04T03:00:00Z")).toBe(false);
    expect(isDue({ frequency: "quarter_hour" }, "2027-01-04T03:45:00Z")).toBe(
      true,
    );
  });
});

it("rejects times between slots and unknown time zones", () => {
  expect(scheduleSchema.safeParse(settings).success).toBe(true);
  for (const change of [{ time: "09:10" }, { timeZone: "Mars/Base" }]) {
    expect(scheduleSchema.safeParse({ ...settings, ...change }).success).toBe(
      false,
    );
  }
});
