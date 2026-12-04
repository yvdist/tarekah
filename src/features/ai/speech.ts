import type { AiProvider } from "@/db/schema/enum-values";

// Providers that support Neural Text-to-Speech via AI SDK 7 `generateSpeech`.
// Checked on 2026-12-04 against installed @ai-sdk/openai and @ai-sdk/google
// type definitions (OpenAISpeechModelId, GoogleSpeechModelId).
export const SPEECH_MODELS = {
  openai: "gpt-4o-mini-tts",
  google: "gemini-2.5-flash-preview-tts",
} as const satisfies Partial<Record<AiProvider, string>>;

export type SpeechProvider = keyof typeof SPEECH_MODELS;

export const SPEECH_VOICES: Record<SpeechProvider, string> = {
  openai: "alloy",
  google: "Kore",
};

const PREFERENCE: ReadonlyArray<SpeechProvider> = ["openai", "google"];

const canSpeak = (provider: AiProvider): provider is SpeechProvider =>
  provider in SPEECH_MODELS;

export function pickSpeechProvider(
  active: AiProvider | null,
  saved: ReadonlyArray<AiProvider>,
): SpeechProvider | null {
  if (active && canSpeak(active) && saved.includes(active)) {
    return active;
  }

  return PREFERENCE.find((provider) => saved.includes(provider)) ?? null;
}
