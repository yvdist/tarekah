import { AI_PROVIDERS, type AiProvider } from "@/db/schema/enum-values";

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  anthropic: "Anthropic (Claude)",
  openai: "OpenAI",
  google: "Google (Gemini)",
  deepseek: "DeepSeek",
  openrouter: "OpenRouter",
  groq: "Groq",
};

export const AI_PROVIDER_OPTIONS = AI_PROVIDERS.map((value) => ({
  value,
  label: AI_PROVIDER_LABELS[value],
}));

// Suggestions for the model field, the first one being the default. Any other
// id can be typed in, so a list that has gone stale never locks anyone out.
// Checked against each provider's model page on 2026-10-10, and OpenRouter/Groq
// docs on 2026-12-04:
// platform.claude.com/docs/en/about-claude/models/overview,
// developers.openai.com/api/docs/models, ai.google.dev/gemini-api/docs/models,
// api-docs.deepseek.com/quick_start/pricing,
// openrouter.ai/docs/guides/routing/routers/free-models-router,
// console.groq.com/docs/models.
export const SUGGESTED_MODELS: Record<AiProvider, ReadonlyArray<string>> = {
  anthropic: [
    "claude-sonnet-5-5",
    "claude-opus-5-5",
    "claude-haiku-5-5",
    "claude-fable-5-1",
  ],
  openai: ["gpt-6.1-sol", "gpt-6-astra", "gpt-6-luna"],
  google: ["gemini-3.6-flash", "gemini-3.8-flash", "gemini-3.5-flash-lite"],
  deepseek: ["deepseek-flash", "deepseek-v4-pro"],
  openrouter: ["openrouter/free", "openrouter/auto"],
  groq: ["llama-3.3-70b-versatile", "llama-3.1-8b-instant"],
};

export const AI_PROVIDER_GUIDE: Record<
  AiProvider,
  { keyUrl: string; freeTier: boolean; note: string }
> = {
  google: {
    keyUrl: "https://aistudio.google.com/apikey",
    freeTier: true,
    note: "Ada kuota gratis tanpa kartu kredit lewat Google AI Studio, plus mendukung transkripsi suara.",
  },
  groq: {
    keyUrl: "https://console.groq.com/keys",
    freeTier: true,
    note: "Gratis dengan rate limit harian, respon sangat cepat, dan mendukung transkripsi suara (Whisper).",
  },
  openrouter: {
    keyUrl: "https://openrouter.ai/keys",
    freeTier: true,
    note: "Satu key untuk banyak model; pilih openrouter/free untuk mencoba model gratis.",
  },
  anthropic: {
    keyUrl: "https://console.anthropic.com/settings/keys",
    freeTier: false,
    note: "Butuh saldo prabayar di Anthropic Console.",
  },
  openai: {
    keyUrl: "https://platform.openai.com/api-keys",
    freeTier: false,
    note: "Butuh saldo prabayar di OpenAI Platform; mendukung juga transkripsi suara.",
  },
  deepseek: {
    keyUrl: "https://platform.deepseek.com/api_keys",
    freeTier: false,
    note: "Biaya sangat terjangkau dengan saldo prabayar di DeepSeek Platform.",
  },
};

export const defaultModel = (provider: AiProvider) =>
  SUGGESTED_MODELS[provider][0];
