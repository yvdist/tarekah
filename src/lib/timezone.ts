export const DEFAULT_TIME_ZONE = "Asia/Jakarta";

export const COMMON_TIME_ZONES: ReadonlyArray<{
  value: string;
  label: string;
}> = [
  { value: "Asia/Jakarta", label: "WIB — Asia/Jakarta (UTC+7)" },
  { value: "Asia/Makassar", label: "WITA — Asia/Makassar (UTC+8)" },
  { value: "Asia/Jayapura", label: "WIT — Asia/Jayapura (UTC+9)" },
  { value: "Asia/Singapore", label: "SGT — Asia/Singapore (UTC+8)" },
  { value: "UTC", label: "UTC (UTC+0)" },
  { value: "Europe/London", label: "GMT/BST — Europe/London" },
  { value: "America/New_York", label: "ET — America/New_York" },
  { value: "America/Los_Angeles", label: "PT — America/Los_Angeles" },
  { value: "Australia/Sydney", label: "AET — Australia/Sydney" },
];

const INDONESIAN_TZ_LABELS: Record<string, string> = {
  "Asia/Jakarta": "WIB",
  "Asia/Pontianak": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export function isValidTimeZone(value: string): boolean {
  if (!value.trim()) {
    return false;
  }

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export function resolveTimeZone(value?: string | null): string {
  if (value && isValidTimeZone(value)) {
    return value;
  }

  return DEFAULT_TIME_ZONE;
}

export function shortTimeZoneLabel(
  timeZone: string,
  date: Date = new Date(),
): string {
  const safeTz = resolveTimeZone(timeZone);
  const mapped = INDONESIAN_TZ_LABELS[safeTz];

  if (mapped) {
    return mapped;
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    timeZoneName: "short",
  }).formatToParts(date);

  return parts.find((part) => part.type === "timeZoneName")?.value ?? safeTz;
}
