import { describe, expect, it } from "vitest";
import {
  pickRealtimeProvider,
  REALTIME_AUDIO_RATES,
  REALTIME_MODELS,
} from "./realtime";

describe("pickRealtimeProvider", () => {
  it("prefers the active provider when it supports realtime", () => {
    expect(pickRealtimeProvider("openai", ["google", "openai"])).toBe("openai");
    expect(pickRealtimeProvider("google", ["openai", "google"])).toBe("google");
  });

  it("falls back to google first, then openai, when active does not support realtime", () => {
    expect(
      pickRealtimeProvider("anthropic", ["anthropic", "openai", "google"]),
    ).toBe("google");
    expect(pickRealtimeProvider("groq", ["groq", "openai"])).toBe("openai");
    expect(pickRealtimeProvider(null, ["openai"])).toBe("openai");
  });

  it("returns null when no saved provider supports realtime", () => {
    expect(pickRealtimeProvider("anthropic", ["anthropic", "groq"])).toBeNull();
    expect(pickRealtimeProvider(null, [])).toBeNull();
  });

  it("exposes valid realtime models and sample rates", () => {
    expect(REALTIME_MODELS.google).toBe("gemini-3.1-flash-live-preview");
    expect(REALTIME_MODELS.openai).toBe("gpt-realtime");
    expect(REALTIME_AUDIO_RATES.google).toEqual({
      input: 16_000,
      output: 24_000,
    });
    expect(REALTIME_AUDIO_RATES.openai).toEqual({
      input: 24_000,
      output: 24_000,
    });
  });
});
