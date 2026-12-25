import { describe, expect, it } from "vitest";
import {
  formatDay,
  formatMs,
  formatSuccessRate,
} from "@/features/insights/lib/format";
import {
  isTimeZoneName,
  toCurrentName,
} from "@/features/insights/lib/time-zone";

describe("isTimeZoneName", () => {
  it("accepts IANA names", () => {
    for (const name of [
      "UTC",
      "Asia/Kolkata",
      "Asia/Calcutta",
      "America/Argentina/Buenos_Aires",
      "Etc/GMT+5",
    ]) {
      expect(isTimeZoneName(name)).toBe(true);
    }
  });

  it("rejects offsets, unknown names and SQL", () => {
    for (const name of ["", "+05:30", "Mars/Base", "UTC'; SELECT 1 --"]) {
      expect(isTimeZoneName(name)).toBe(false);
    }
  });
});

describe("toCurrentName", () => {
  it("replaces old names and keeps the rest", () => {
    expect(toCurrentName("Asia/Calcutta")).toBe("Asia/Kolkata");
    expect(toCurrentName("Europe/Paris")).toBe("Europe/Paris");
  });
});

describe("formatting", () => {
  it("never rounds a failure away", () => {
    expect(formatSuccessRate(2999, 1)).toBe("99.9%");
    expect(formatSuccessRate(3, 0)).toBe("100%");
    expect(formatSuccessRate(0, 0)).toBe("-");
  });

  it("formats durations and days", () => {
    expect(formatMs(null)).toBe("-");
    expect(formatMs(12.4)).toBe("12 ms");
    expect(formatDay("2026-01-05")).toBe("Jan 5");
  });
});
