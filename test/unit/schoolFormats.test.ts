import { afterEach, describe, expect, it } from "vitest";
import {
  formatClock,
  formatDate,
  formatDateTime,
  formatDayParts,
  formatMoney,
  formatNumber,
  formatTime,
  monthLabel,
  schoolDay,
  setSchoolFormats,
  weekdayName
} from "@/common/utils/format";

/* Dates, times and amounts follow the school's settings (D-90), never the browser's locale */
describe("school formats", () => {
  afterEach(() => setSchoolFormats(null));

  it("writes a school day day-first, never shifted by a time zone", () => {
    expect(formatDate("2026-12-09")).toBe("9 Dec 2026");
    expect(formatDate("2026-09-01")).toBe("1 Sep 2026");
    setSchoolFormats({ timezone: "America/Los_Angeles" });
    expect(formatDate("2026-12-09")).toBe("9 Dec 2026");
  });

  it("puts a timestamp on the school's calendar and clock", () => {
    /* 20:00 UTC is 01:30 the next day in India, 12:00 in Los Angeles */
    const at = "2026-12-09T20:00:00Z";
    expect(schoolDay(at)).toBe("2026-12-10");
    expect(formatDateTime(at)).toBe("10 Dec 2026, 1:30 AM");
    setSchoolFormats({ timezone: "America/Los_Angeles", timeFormat: "24_HOUR" });
    expect(formatDateTime(at)).toBe("9 Dec 2026, 12:00");
  });

  it("uses the 12-hour or 24-hour clock", () => {
    expect(formatTime("2026-12-09T09:00:00Z")).toBe("2:30 PM");
    expect(formatClock("14:30:00")).toBe("2:30 PM");
    expect(formatClock("00:05")).toBe("12:05 AM");
    setSchoolFormats({ timeFormat: "24_HOUR" });
    expect(formatTime("2026-12-09T09:00:00Z")).toBe("14:30");
    expect(formatClock("08:05:00")).toBe("08:05");
  });

  it("names weekdays and months in English", () => {
    expect(weekdayName("2026-12-09")).toBe("Wednesday");
    expect(weekdayName("2026-12-09", "short")).toBe("Wed");
    expect(formatDayParts("2026-10-22", { weekday: "long", month: "long" })).toBe("Thursday, 22 October");
    expect(monthLabel("2026-09")).toBe("September 2026");
    expect(monthLabel("2026-09", "short")).toBe("Sep 2026");
  });

  it("groups amounts the Indian or the international way", () => {
    expect(formatMoney(174840.64)).toBe("₹1,74,840.64");
    expect(formatNumber(1234567)).toBe("12,34,567");
    setSchoolFormats({ numberGrouping: "INTERNATIONAL" });
    expect(formatMoney(174840.64)).toBe("₹174,840.64");
    expect(formatMoney(1500, "USD")).toBe("$1,500.00");
    expect(formatNumber(1234567)).toBe("1,234,567");
  });
});
