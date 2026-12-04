import { z } from "zod";
import { isValidTimeZone } from "@/lib/timezone";
import { MAX_SETTING_DAYS } from "./constants";

// Form fields arrive as strings.
const days = z
  .string()
  .trim()
  .regex(/^\d+$/, "Isi dengan angka bulat")
  .transform(Number)
  .refine((value) => value >= 1 && value <= MAX_SETTING_DAYS, {
    message: `Isi antara 1 dan ${MAX_SETTING_DAYS} hari`,
  });

export const followUpSettingsSchema = z
  .object({
    followUpAfterDays: days,
    ghostedAfterDays: days,
  })
  .refine((value) => value.ghostedAfterDays > value.followUpAfterDays, {
    path: ["ghostedAfterDays"],
    message: "Harus lebih besar dari batas follow-up",
  });

export type FollowUpSettingsInput = z.input<typeof followUpSettingsSchema>;
export type FollowUpSettingsValues = z.output<typeof followUpSettingsSchema>;

export const timeZoneSettingsSchema = z.object({
  timeZone: z
    .string()
    .trim()
    .min(1, "Pilih zona waktu")
    .max(100, "Zona waktu tidak valid")
    .refine(isValidTimeZone, "Zona waktu tidak valid"),
});

export type TimeZoneSettingsInput = z.input<typeof timeZoneSettingsSchema>;
export type TimeZoneSettingsValues = z.output<typeof timeZoneSettingsSchema>;

export const deleteAccountSchema = z.object({
  confirmation: z.literal("HAPUS", {
    message: "Ketik HAPUS untuk mengonfirmasi penghapusan akun",
  }),
});
