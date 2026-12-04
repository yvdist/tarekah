"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { signOut } from "@/auth";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { invalidResult, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import { deleteUserAccount } from "./data";
import {
  deleteAccountSchema,
  followUpSettingsSchema,
  timeZoneSettingsSchema,
} from "./schemas";

export async function updateFollowUpSettings(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = followUpSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: "Periksa kembali isian form.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  await db
    .insert(userSettings)
    .values({ ...parsed.data, userId: user.id })
    .onConflictDoUpdate({ target: userSettings.userId, set: parsed.data });

  updateTag(`settings:${user.id}`);

  return { ok: true, data: undefined };
}

export async function updateTimeZoneSettings(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = timeZoneSettingsSchema.safeParse(input);

  if (!parsed.success) {
    return invalidResult(parsed.error);
  }

  await db
    .insert(userSettings)
    .values({ ...parsed.data, userId: user.id })
    .onConflictDoUpdate({ target: userSettings.userId, set: parsed.data });

  updateTag(`settings:${user.id}`);

  return { ok: true, data: undefined };
}

export async function dismissOnboardingAction(): Promise<ActionResult> {
  const user = await requireUser();
  const now = new Date();

  await db
    .insert(userSettings)
    .values({ userId: user.id, onboardingDismissedAt: now })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { onboardingDismissedAt: now },
    });

  updateTag(`settings:${user.id}`);

  return { ok: true, data: undefined };
}

export async function deleteAccountAction(
  input: unknown,
): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = deleteAccountSchema.safeParse(input);

  if (!parsed.success) {
    return invalidResult(parsed.error);
  }

  await deleteUserAccount(db, user.id);
  await signOut({ redirectTo: "/" });

  return { ok: true, data: undefined };
}
