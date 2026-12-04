import { describe, expect, it } from "vitest";
import { PRACTICE_INTERVIEW_TYPES } from "@/db/schema/enum-values";
import {
  analyzeSpeechViseme,
  computeActiveListeningNod,
  deriveInterviewerActivity,
  pickInterviewerPersona,
  smoothAudioLevel,
} from "./avatar";

describe("avatar engine", () => {
  it("maps every PracticeInterviewType to a valid persona", () => {
    for (const interviewType of PRACTICE_INTERVIEW_TYPES) {
      const persona = pickInterviewerPersona(interviewType);
      expect(persona.name.length).toBeGreaterThan(0);
      expect(persona.initials).toHaveLength(2);
      expect(persona.portraitSrc).toMatch(
        /^\/images\/interviewers\/[a-z]+\.jpg$/,
      );
      expect(persona.portraitAlt.length).toBeGreaterThan(0);
    }

    expect(pickInterviewerPersona("hr_screening").id).toBe("rani");
    expect(pickInterviewerPersona("behavioral").id).toBe("rani");
    expect(pickInterviewerPersona("system_design").id).toBe("bima");
    expect(pickInterviewerPersona("cv_deep_dive").id).toBe("bima");
    expect(pickInterviewerPersona("technical_backend").id).toBe("nadia");
    expect(pickInterviewerPersona("ai_builder").id).toBe("nadia");
  });

  it("classifies speech energy into 5 visemes", () => {
    expect(
      analyzeSpeechViseme({
        rms: 0.01,
        lowEnergy: 0,
        midEnergy: 0,
        highEnergy: 0,
      }),
    ).toBe("closed");

    expect(
      analyzeSpeechViseme({
        rms: 0.09,
        lowEnergy: 0.1,
        midEnergy: 0.2,
        highEnergy: 0.3,
      }),
    ).toBe("narrow");

    expect(
      analyzeSpeechViseme({
        rms: 0.22,
        lowEnergy: 0.5,
        midEnergy: 0.2,
        highEnergy: 0.1,
      }),
    ).toBe("round");

    expect(
      analyzeSpeechViseme({
        rms: 0.22,
        lowEnergy: 0.2,
        midEnergy: 0.4,
        highEnergy: 0.2,
      }),
    ).toBe("medium");

    expect(
      analyzeSpeechViseme({
        rms: 0.45,
        lowEnergy: 0.4,
        midEnergy: 0.5,
        highEnergy: 0.3,
      }),
    ).toBe("wide");
  });

  it("smooths audio level asymmetrically and clamps to [0, 1]", () => {
    const rising = smoothAudioLevel(0, 1, 0.45, 0.22);
    const falling = smoothAudioLevel(1, 0, 0.45, 0.22);

    expect(rising).toBeCloseTo(0.45, 5);
    expect(falling).toBeCloseTo(0.78, 5);
    expect(smoothAudioLevel(-0.5, -1)).toBe(0);
    expect(smoothAudioLevel(1.5, 2)).toBe(1);
  });

  it("computes active listening nod only when candidate audio is active", () => {
    expect(computeActiveListeningNod(0.05, 500)).toBe(0);
    expect(computeActiveListeningNod(0.12, 500)).toBe(0);

    const nod = computeActiveListeningNod(0.35, 227);
    expect(nod).toBeGreaterThanOrEqual(0);
    expect(nod).toBeLessThanOrEqual(2.5);
  });

  it("derives activity state with speaking > thinking > listening > idle precedence", () => {
    expect(
      deriveInterviewerActivity({
        isStreaming: true,
        isInterviewerSpeaking: true,
        isCandidateSpeaking: true,
      }),
    ).toBe("speaking");

    expect(
      deriveInterviewerActivity({
        isStreaming: true,
        isInterviewerSpeaking: false,
        isCandidateSpeaking: true,
      }),
    ).toBe("thinking");

    expect(
      deriveInterviewerActivity({
        isStreaming: false,
        isInterviewerSpeaking: false,
        isCandidateSpeaking: true,
      }),
    ).toBe("listening");

    expect(
      deriveInterviewerActivity({
        isStreaming: false,
        isInterviewerSpeaking: false,
        isCandidateSpeaking: false,
      }),
    ).toBe("idle");
  });
});
