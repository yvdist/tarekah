import { describe, expect, it } from "vitest";
import { parseDateTimeLocal, toDateTimeLocalValue } from "./format";

describe("parseDateTimeLocal", () => {
  it("reads the value as WIB", () => {
    expect(parseDateTimeLocal("2026-10-09T09:30").toISOString()).toBe(
      "2026-10-09T02:30:00.000Z",
    );
  });

  it("crosses into the previous UTC day for early hours", () => {
    expect(parseDateTimeLocal("2026-10-09T03:00").toISOString()).toBe(
      "2026-10-08T20:00:00.000Z",
    );
  });

  it("returns an invalid date for an impossible value", () => {
    expect(Number.isNaN(parseDateTimeLocal("2026-13-40T99:99").getTime())).toBe(
      true,
    );
  });
});

describe("toDateTimeLocalValue", () => {
  it("formats a timestamp as a WIB datetime-local value", () => {
    expect(toDateTimeLocalValue(new Date("2026-10-08T20:00:00Z"))).toBe(
      "2026-10-09T03:00",
    );
  });

  it("round-trips with parseDateTimeLocal", () => {
    const value = "2026-12-31T23:45";

    expect(toDateTimeLocalValue(parseDateTimeLocal(value))).toBe(value);
    expect(
      toDateTimeLocalValue(
        parseDateTimeLocal(value, "America/New_York"),
        "America/New_York",
      ),
    ).toBe(value);
  });

  it("supports non-WIB time zones", () => {
    expect(
      parseDateTimeLocal("2026-10-09T09:30", "Asia/Makassar").toISOString(),
    ).toBe("2026-10-09T01:30:00.000Z");
    expect(
      parseDateTimeLocal("2026-07-15T10:00", "America/New_York").toISOString(),
    ).toBe("2026-07-15T14:00:00.000Z");
  });
});
