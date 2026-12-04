import { DEFAULT_TIME_ZONE, resolveTimeZone } from "@/lib/timezone";

function dateTimeLocalFormatter(timeZone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: resolveTimeZone(timeZone),
  });
}

function partsInZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  return Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
}

// "YYYY-MM-DDTHH:mm" from a datetime-local input, read in the given IANA zone.
export function parseDateTimeLocal(
  value: string,
  timeZone: string = DEFAULT_TIME_ZONE,
) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);

  if (!match) {
    return new Date(Number.NaN);
  }

  const [, y, m, d, hh, mm] = match;
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  const hour = Number(hh);
  const minute = Number(mm);

  const probe = new Date(Date.UTC(year, month - 1, day, hour, minute, 0));

  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day ||
    probe.getUTCHours() !== hour ||
    probe.getUTCMinutes() !== minute
  ) {
    return new Date(Number.NaN);
  }

  const safeTz = resolveTimeZone(timeZone);
  const targetUtc = probe.getTime();
  const offset = partsInZone(probe, safeTz) - targetUtc;
  const candidate = new Date(targetUtc - offset);
  const refineOffset = partsInZone(candidate, safeTz) - targetUtc;

  return new Date(candidate.getTime() - refineOffset);
}

// The inverse, for the default value of a datetime-local input.
export function toDateTimeLocalValue(
  value: Date,
  timeZone: string = DEFAULT_TIME_ZONE,
) {
  return dateTimeLocalFormatter(timeZone).format(value).replace(" ", "T");
}
