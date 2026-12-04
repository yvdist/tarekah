import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { db } from "@/db";
import { requireUser } from "@/lib/auth";
import { todayInTimeZone, type DateRange } from "./range";
import { queryPracticeSteps, queryStats, queryWeekly } from "./stats";

export type DashboardStats = Awaited<ReturnType<typeof queryStats>>;
export type PracticeSteps = Awaited<ReturnType<typeof queryPracticeSteps>>;
export type WeeklyCount = Awaited<ReturnType<typeof queryWeekly>>[number];

export async function getDashboardStats(range: Pick<DateRange, "from" | "to">) {
  const user = await requireUser();

  return loadStatsByUserId(user.id, range.from, range.to);
}

// Completed practice sessions in the same range as the statistics.
export async function getPracticeSteps(
  range: Pick<DateRange, "from" | "to">,
  timeZone?: string,
) {
  const user = await requireUser();

  return loadPracticeStepsByUserId(user.id, range.from, range.to, timeZone);
}

// Always the latest weeks, whatever the date filter says.
export async function getWeeklyApplications(timeZone?: string) {
  const user = await requireUser();

  // The clock is read here, outside the cached function, at request time.
  await connection();

  return loadWeeklyByUserId(user.id, todayInTimeZone(Date.now(), timeZone));
}

// The cached functions below stay unexported: taking a userId argument, they
// must only be reachable through the session-resolving functions above.

async function loadStatsByUserId(
  userId: string,
  from: string | null,
  to: string | null,
) {
  "use cache";
  cacheTag(`applications:${userId}`, `documents:${userId}`);
  cacheLife("hours");

  return queryStats(db, userId, from, to);
}

async function loadPracticeStepsByUserId(
  userId: string,
  from: string | null,
  to: string | null,
  timeZone?: string,
) {
  "use cache";
  cacheTag(`practice:${userId}`, `settings:${userId}`);
  cacheLife("hours");

  return queryPracticeSteps(db, userId, from, to, timeZone);
}

async function loadWeeklyByUserId(userId: string, today: string) {
  "use cache";
  cacheTag(`applications:${userId}`);
  cacheLife("hours");

  return queryWeekly(db, userId, today);
}
