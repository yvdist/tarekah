import type { AiProvider } from "@/db/schema/enum-values";

// Providers with client-safe ephemeral WebSocket realtime voice support via
// AI SDK 7 `experimental_realtime`. Checked against installed
// `node_modules/ai/docs/03-ai-sdk-core/36-realtime.mdx` and provider `.d.ts`.
export const REALTIME_MODELS = {
  google: "gemini-3.1-flash-live-preview",
  openai: "gpt-realtime",
} as const satisfies Partial<Record<AiProvider, string>>;

export type RealtimeProvider = keyof typeof REALTIME_MODELS;

export const REALTIME_PROVIDER_LABELS: Record<RealtimeProvider, string> = {
  google: "Gemini Live",
  openai: "OpenAI Realtime",
};

export const REALTIME_VOICES: Record<RealtimeProvider, string> = {
  google: "Kore",
  openai: "alloy",
};

export const REALTIME_AUDIO_RATES: Record<
  RealtimeProvider,
  { input: number; output: number }
> = {
  google: { input: 16_000, output: 24_000 },
  openai: { input: 24_000, output: 24_000 },
};

const PREFERENCE: ReadonlyArray<RealtimeProvider> = ["google", "openai"];

const canRealtime = (provider: AiProvider): provider is RealtimeProvider =>
  provider in REALTIME_MODELS;

export function pickRealtimeProvider(
  active: AiProvider | null,
  saved: ReadonlyArray<AiProvider>,
): RealtimeProvider | null {
  if (active && canRealtime(active) && saved.includes(active)) {
    return active;
  }

  return PREFERENCE.find((provider) => saved.includes(provider)) ?? null;
}

export type RealtimeSessionBootstrap = {
  provider: RealtimeProvider;
  modelId: string;
  token: string;
  url: string;
  expiresAt: number | null;
  voice: string;
  inputSampleRate: number;
  outputSampleRate: number;
  instructions: string;
  openingContext: string;
  fake?: boolean;
};
