import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import {
  activeSegmentForAnswer,
  generateInterviewBlueprint,
  tidyBlueprint,
} from "./blueprint";

const sampleBlueprint = {
  segments: [
    {
      title: "Pembukaan",
      objective: "Memahami latar belakang.",
      targetTurns: 1,
      resumeProbes: [],
    },
    {
      title: "Pendalaman Proyek CV",
      objective: "Menggali arsitektur migrasi.",
      targetTurns: 2,
      resumeProbes: ["Migrasi database zero-downtime"],
    },
    {
      title: "Problem Solving",
      objective: "Menguji trade-off teknis.",
      targetTurns: 2,
      resumeProbes: [],
    },
  ],
};

describe("tidyBlueprint", () => {
  it("drops blank segments, clamps turns, and trims probes", () => {
    const tidied = tidyBlueprint({
      segments: [
        { title: "  ", objective: "Empty", targetTurns: 1, resumeProbes: [] },
        {
          title: "  Segmen 1 ",
          objective: "  Tujuan 1 ",
          targetTurns: 0,
          resumeProbes: ["  Probe A ", "", "Probe B", "Probe C", "Probe D"],
        },
      ],
    });

    expect(tidied.segments).toEqual([
      {
        title: "Segmen 1",
        objective: "Tujuan 1",
        targetTurns: 1,
        resumeProbes: ["Probe A", "Probe B", "Probe C"],
      },
    ]);
  });
});

describe("activeSegmentForAnswer", () => {
  it("maps answer counts to the active segment", () => {
    expect(activeSegmentForAnswer(sampleBlueprint, 0)?.index).toBe(0);
    expect(activeSegmentForAnswer(sampleBlueprint, 1)?.index).toBe(1);
    expect(activeSegmentForAnswer(sampleBlueprint, 2)?.index).toBe(1);
    expect(activeSegmentForAnswer(sampleBlueprint, 3)?.index).toBe(2);
    expect(activeSegmentForAnswer(sampleBlueprint, 99)?.index).toBe(2);
    expect(activeSegmentForAnswer(null, 0)).toBeNull();
  });
});

describe("generateInterviewBlueprint", () => {
  it("returns the tidied blueprint from the model", async () => {
    const model = new MockLanguageModelV4({
      doGenerate: async () => ({
        content: [{ type: "text", text: JSON.stringify(sampleBlueprint) }],
        finishReason: { unified: "stop", raw: undefined },
        usage: {
          inputTokens: {
            total: 1,
            noCache: 1,
            cacheRead: undefined,
            cacheWrite: undefined,
          },
          outputTokens: { total: 1, text: 1, reasoning: undefined },
        },
        warnings: [],
      }),
    });

    const result = await generateInterviewBlueprint({
      model,
      interviewType: "cv_deep_dive",
      level: "senior",
      language: "id",
      maxTurns: 6,
      targetRole: "Backend Engineer",
      focusTopics: "PostgreSQL",
      application: null,
      resume: "Memimpin migrasi database zero-downtime.",
    });

    expect(result).toEqual(sampleBlueprint);
  });
});
