import { DEFAULT_TIME_ZONE, resolveTimeZone } from "@/lib/timezone";

// The hour of the day in the given zone, 0 to 23. `now` is passed in so the
// caller decides where the clock is read.
export function hourInTimeZone(
  now: number,
  timeZone: string = DEFAULT_TIME_ZONE,
) {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone: resolveTimeZone(timeZone),
    }).format(new Date(now)),
  );
}

export const hourInJakarta = (now: number) =>
  hourInTimeZone(now, DEFAULT_TIME_ZONE);

// The dashboard greets in Sundanese, by time of day.
export function greetingFor(hour: number) {
  if (hour >= 4 && hour < 11) {
    return "Wilujeng énjing";
  }

  if (hour >= 11 && hour < 15) {
    return "Wilujeng siang";
  }

  if (hour >= 15 && hour < 19) {
    return "Wilujeng sonten";
  }

  return "Wilujeng wengi";
}

// "Jumat, 9 Okt 2026", in the given zone.
export function formatLongDate(
  now: number,
  timeZone: string = DEFAULT_TIME_ZONE,
) {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: resolveTimeZone(timeZone),
  }).format(new Date(now));
}
