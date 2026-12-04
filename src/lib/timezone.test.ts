import { describe, expect, it } from "vitest";
import {
  DEFAULT_TIME_ZONE,
  isValidTimeZone,
  resolveTimeZone,
  shortTimeZoneLabel,
} from "./timezone";

describe("isValidTimeZone", () => {
  it("accepts valid IANA time zones", () => {
    expect(isValidTimeZone("Asia/Jakarta")).toBe(true);
    expect(isValidTimeZone("UTC")).toBe(true);
    expect(isValidTimeZone("America/New_York")).toBe(true);
  });

  it("rejects empty or invalid time zones", () => {
    expect(isValidTimeZone("")).toBe(false);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
  });
});

describe("resolveTimeZone", () => {
  it("returns the given time zone when valid, otherwise DEFAULT_TIME_ZONE", () => {
    expect(resolveTimeZone("Asia/Makassar")).toBe("Asia/Makassar");
    expect(resolveTimeZone(null)).toBe(DEFAULT_TIME_ZONE);
    expect(resolveTimeZone("Invalid/Zone")).toBe(DEFAULT_TIME_ZONE);
  });
});

describe("shortTimeZoneLabel", () => {
  it("uses Indonesian abbreviations for WIB, WITA, and WIT", () => {
    expect(shortTimeZoneLabel("Asia/Jakarta")).toBe("WIB");
    expect(shortTimeZoneLabel("Asia/Makassar")).toBe("WITA");
    expect(shortTimeZoneLabel("Asia/Jayapura")).toBe("WIT");
  });

  it("falls back to Intl short timeZoneName for other zones", () => {
    expect(shortTimeZoneLabel("UTC")).toBe("UTC");
  });
});
