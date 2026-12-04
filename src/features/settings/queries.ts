import "server-only";
import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { resolveTimeZone } from "@/lib/timezone";
import { DEFAULT_FOLLOW_UP_SETTINGS, type FollowUpSettings } from "./constants";

export async function getFollowUpSettings() {
  const user = await requireUser();

  return findFollowUpSettingsByUserId(user.id);
}

export async function getUserTimeZone() {
  const user = await requireUser();

  return findTimeZoneByUserId(user.id);
}

export async function getOnboardingStatus() {
  const user = await requireUser();

  return findOnboardingByUserId(user.id);
}

// Unexported: taking a userId argument, it must only be reachable through the
// session-resolving function above.
async function findFollowUpSettingsByUserId(
  userId: string,
): Promise<FollowUpSettings> {
  "use cache";
  cacheTag(`settings:${userId}`);
  cacheLife("hours");

  const [settings] = await db
    .select({
      followUpAfterDays: userSettings.followUpAfterDays,
      ghostedAfterDays: userSettings.ghostedAfterDays,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return settings ?? DEFAULT_FOLLOW_UP_SETTINGS;
}

async function findTimeZoneByUserId(userId: string): Promise<string> {
  "use cache";
  cacheTag(`settings:${userId}`);
  cacheLife("hours");

  const [settings] = await db
    .select({ timeZone: userSettings.timeZone })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return resolveTimeZone(settings?.timeZone);
}

async function findOnboardingByUserId(
  userId: string,
): Promise<{ dismissed: boolean }> {
  "use cache";
  cacheTag(`settings:${userId}`);
  cacheLife("hours");

  const [settings] = await db
    .select({ onboardingDismissedAt: userSettings.onboardingDismissedAt })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  return { dismissed: Boolean(settings?.onboardingDismissedAt) };
}
