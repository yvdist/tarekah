import { describe, expect, it } from "vitest";
import { pickSpeechProvider, SPEECH_MODELS } from "./speech";

describe("SPEECH_MODELS", () => {
  it("names a model for OpenAI and Google", () => {
    expect(Object.keys(SPEECH_MODELS).sort()).toEqual(["google", "openai"]);
  });
});

describe("pickSpeechProvider", () => {
  it("uses the active provider when it supports speech", () => {
    expect(pickSpeechProvider("google", ["google", "openai"])).toBe("google");
  });

  it("falls back to a saved speech-capable key when active cannot speak", () => {
    expect(pickSpeechProvider("groq", ["groq", "google"])).toBe("google");
    expect(
      pickSpeechProvider("anthropic", ["anthropic", "openai", "google"]),
    ).toBe("openai");
  });

  it("returns null when no saved key supports speech", () => {
    expect(pickSpeechProvider("groq", ["groq", "deepseek"])).toBeNull();
    expect(pickSpeechProvider(null, [])).toBeNull();
  });
});
