import type { PracticeInterviewType } from "@/db/schema/enum-values";

export type InterviewerVisualMode = "character" | "orb";

export type InterviewerActivityState =
  "idle" | "thinking" | "speaking" | "listening";

export type SpeechViseme = "closed" | "narrow" | "medium" | "wide" | "round";

export type InterviewerPersonaId = "rani" | "bima" | "nadia";

export type InterviewerPersona = {
  id: InterviewerPersonaId;
  name: string;
  initials: string;
  roleLabel: string;
  roleLabelEn: string;
  subtitle: string;
  portraitSrc: string;
  portraitAlt: string;
};

export type InterviewerAvatarProps = {
  persona: InterviewerPersona;
  activity: InterviewerActivityState;
  viseme: SpeechViseme;
  speechLevel: number;
  candidateLevel: number;
  reducedMotion?: boolean;
};

export const INTERVIEWER_PERSONAS: Record<
  InterviewerPersonaId,
  InterviewerPersona
> = {
  rani: {
    id: "rani",
    name: "Rani Kusuma",
    initials: "RK",
    roleLabel: "Talent Acquisition",
    roleLabelEn: "Talent Acquisition",
    subtitle: "Tenang dan suportif",
    portraitSrc: "/images/interviewers/rani.jpg",
    portraitAlt: "Rani Kusuma, Talent Acquisition",
  },
  bima: {
    id: "bima",
    name: "Bima Pratama",
    initials: "BP",
    roleLabel: "Engineering Manager",
    roleLabelEn: "Engineering Manager",
    subtitle: "Terstruktur dan analitis",
    portraitSrc: "/images/interviewers/bima.jpg",
    portraitAlt: "Bima Pratama, Engineering Manager",
  },
  nadia: {
    id: "nadia",
    name: "Nadia Larasati",
    initials: "NL",
    roleLabel: "Tech Lead",
    roleLabelEn: "Tech Lead",
    subtitle: "Fokus pada kedalaman teknis",
    portraitSrc: "/images/interviewers/nadia.jpg",
    portraitAlt: "Nadia Larasati, Tech Lead",
  },
};

const PERSONA_BY_INTERVIEW_TYPE: Record<
  PracticeInterviewType,
  InterviewerPersonaId
> = {
  hr_screening: "rani",
  behavioral: "rani",
  system_design: "bima",
  system_design_light: "bima",
  case_study: "bima",
  cv_deep_dive: "bima",
  technical_backend: "nadia",
  technical_general: "nadia",
  ai_builder: "nadia",
};

export function pickInterviewerPersona(
  interviewType: PracticeInterviewType,
): InterviewerPersona {
  return INTERVIEWER_PERSONAS[PERSONA_BY_INTERVIEW_TYPE[interviewType]];
}

export function analyzeSpeechViseme(input: {
  rms: number;
  lowEnergy: number;
  midEnergy: number;
  highEnergy: number;
}): SpeechViseme {
  if (input.rms < 0.04) {
    return "closed";
  }

  if (input.rms < 0.14) {
    return "narrow";
  }

  if (input.rms < 0.3) {
    if (input.lowEnergy > input.midEnergy * 1.25) {
      return "round";
    }
    return "medium";
  }

  return "wide";
}

export function smoothAudioLevel(
  previous: number,
  target: number,
  attack = 0.45,
  release = 0.22,
): number {
  const clampedPrevious = Math.min(1, Math.max(0, previous));
  const clampedTarget = Math.min(1, Math.max(0, target));
  const factor = clampedTarget >= clampedPrevious ? attack : release;
  const next = clampedPrevious + (clampedTarget - clampedPrevious) * factor;

  return Math.min(1, Math.max(0, next));
}

export function computeActiveListeningNod(
  candidateLevel: number,
  nowMs: number,
): number {
  if (candidateLevel <= 0.12) {
    return 0;
  }

  const wave = (Math.sin((nowMs / 1000) * Math.PI * 2.2) + 1) / 2;
  return Number((wave * 2.5).toFixed(2));
}

export function deriveInterviewerActivity(input: {
  isStreaming: boolean;
  isInterviewerSpeaking: boolean;
  isCandidateSpeaking: boolean;
}): InterviewerActivityState {
  if (input.isInterviewerSpeaking) {
    return "speaking";
  }

  if (input.isStreaming) {
    return "thinking";
  }

  if (input.isCandidateSpeaking) {
    return "listening";
  }

  return "idle";
}
