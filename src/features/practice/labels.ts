import {
  PRACTICE_INTERVIEW_TYPES,
  PRACTICE_LANGUAGES,
  PRACTICE_LEVELS,
  PRACTICE_TONES,
  type PracticeInterviewType,
  type PracticeLanguage,
  type PracticeLevel,
  type PracticeSessionStatus,
  type PracticeTone,
} from "@/db/schema/enum-values";
import type {
  FeedbackAspect,
  ReadinessSignal,
  RubricDimension,
  RubricRating,
} from "./schemas";
import { SIMULATION_DURATIONS } from "./simulation";

export const FEEDBACK_ASPECT_LABELS: Record<FeedbackAspect, string> = {
  structure: "Struktur",
  specificity: "Kekonkretan",
  relevance: "Relevansi",
  technical_clarity: "Kejelasan teknis",
  conciseness: "Keringkasan",
};

export const RUBRIC_DIMENSION_LABELS: Record<RubricDimension, string> = {
  communication: "Komunikasi",
  structure_star: "Struktur & STAR",
  domain_depth: "Kedalaman domain",
  cv_jd_alignment: "Relevansi CV & posisi",
  problem_solving: "Pemecahan masalah",
};

export const RUBRIC_RATING_LABELS: Record<RubricRating, string> = {
  needs_work: "Perlu diasah",
  solid: "Cukup",
  strong: "Kuat",
};

export const READINESS_SIGNAL_LABELS: Record<ReadinessSignal, string> = {
  not_ready_yet: "Belum siap",
  borderline: "Di ambang siap",
  ready: "Siap",
  strong_fit: "Sangat cocok",
};

export const PRACTICE_LANGUAGE_LABELS: Record<PracticeLanguage, string> = {
  id: "Indonesia",
  en: "Inggris",
};

export const PRACTICE_LANGUAGE_OPTIONS = PRACTICE_LANGUAGES.map((value) => ({
  value,
  label: PRACTICE_LANGUAGE_LABELS[value],
}));

export const INTERVIEW_TYPE_LABELS: Record<PracticeInterviewType, string> = {
  hr_screening: "HR",
  behavioral: "Behavioral",
  technical_backend: "Teknis backend",
  technical_general: "Teknis umum",
  system_design: "System design",
  system_design_light: "System design ringan",
  case_study: "Studi kasus",
  cv_deep_dive: "Pendalaman CV & proyek",
  ai_builder: "AI builder",
};

export const INTERVIEW_TYPE_OPTIONS = PRACTICE_INTERVIEW_TYPES.map((value) => ({
  value,
  label: INTERVIEW_TYPE_LABELS[value],
}));

export const PRACTICE_LEVEL_LABELS: Record<PracticeLevel, string> = {
  entry: "Entry / Fresh grad",
  junior: "Junior",
  mid: "Mid",
  senior: "Senior",
  lead_staff: "Lead / Staff",
};

export const PRACTICE_LEVEL_OPTIONS = PRACTICE_LEVELS.map((value) => ({
  value,
  label: PRACTICE_LEVEL_LABELS[value],
}));

export const PRACTICE_TONE_LABELS: Record<PracticeTone, string> = {
  friendly: "Ramah",
  neutral: "Netral",
  challenging: "Menantang",
};

export const PRACTICE_TONE_OPTIONS = PRACTICE_TONES.map((value) => ({
  value,
  label: PRACTICE_TONE_LABELS[value],
}));

export const SIMULATION_DURATION_OPTIONS = SIMULATION_DURATIONS.map(
  (value) => ({ value, label: `${value} menit` }),
);

// A session left alone is not a failure, so the word for it is plain.
export const SESSION_STATUS_LABELS: Record<PracticeSessionStatus, string> = {
  in_progress: "Berjalan",
  completed: "Selesai",
  abandoned: "Tidak dilanjutkan",
};
