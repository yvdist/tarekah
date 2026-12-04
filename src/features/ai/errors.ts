import {
  APICallError,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  NoTranscriptGeneratedError,
  RetryError,
  StreamProviderError,
} from "ai";
import type { AiProvider } from "@/db/schema/enum-values";
import { AiConfigError } from "./crypto";

export const AI_ERROR_CODES = [
  "not_configured",
  "server_not_ready",
  "unreadable_key",
  "invalid_key",
  "quota",
  "token_limit",
  "rate_limit",
  "timeout",
  "unavailable",
  "model_not_found",
  "rejected",
  "bad_output",
  "unknown",
] as const;

export type AiErrorCode = (typeof AI_ERROR_CODES)[number];

// What the user reads. None of these blames them, and none repeats anything
// the provider said: its message can quote the key or the prompt.
export const AI_ERROR_MESSAGES: Record<AiErrorCode, string> = {
  not_configured: "Belum ada key AI yang aktif. Atur dulu di Pengaturan.",
  server_not_ready: "Fitur AI belum diaktifkan di server ini.",
  unreadable_key:
    "Key yang tersimpan tidak bisa dibuka lagi. Simpan ulang key-mu di Pengaturan.",
  invalid_key:
    "Key-nya belum bisa dipakai. Coba periksa lagi di pengaturan provider-mu.",
  quota:
    "Kuota atau saldo di provider-mu sepertinya habis. Cek tagihannya di sana, lalu coba lagi.",
  token_limit:
    "Batas token di provider-mu sudah terpakai. Cek batas pemakaian di sana, atau pakai key provider lain, lalu coba lagi.",
  rate_limit:
    "Provider sedang membatasi permintaan. Tunggu sebentar, lalu coba lagi.",
  timeout: "Provider terlalu lama menjawab. Coba lagi sebentar lagi.",
  unavailable: "Provider sedang gangguan. Coba lagi beberapa saat lagi.",
  model_not_found:
    "Model itu tidak dikenali provider. Periksa ID model di Pengaturan.",
  rejected:
    "Provider menolak permintaan ini. Biasanya karena ID model tidak dikenali: periksa di Pengaturan.",
  bad_output: "Jawaban dari model tidak terbaca kali ini. Coba lagi.",
  unknown: "Ada yang tidak beres saat menghubungi provider. Coba lagi.",
};

const INVALID_KEY = new Set([
  "authentication_error",
  "permission_error",
  "invalid_api_key",
  "api_key_invalid",
  "unauthenticated",
  "permission_denied",
]);

const QUOTA = new Set([
  "billing_error",
  "insufficient_quota",
  "insufficient_credits",
  "credit_balance_exhausted",
  "billing_not_active",
]);

const NOT_FOUND = new Set([
  "not_found_error",
  "model_not_found",
  "model_decommissioned",
  "not_found",
]);

const RATE_LIMIT = new Set(["rate_limit_exceeded", "rate_limit"]);

const OVERLOADED = new Set([
  "overloaded_error",
  "server_is_overloaded",
  "unavailable",
]);

// The machine-readable words of a provider's error body, lowercased. The
// providers nest them differently: Anthropic { error: { type } }, OpenAI and
// DeepSeek { error: { type, code } }, Google
// { error: { status, details: [{ reason }] } }. DeepSeek documents its errors by
// HTTP status only (401 key, 402 balance, 429 rate, 500 and 503 server), which
// the checks below already cover.
function errorWords(data: unknown): string[] {
  const error = isRecord(data) ? data.error : undefined;

  if (!isRecord(error)) {
    return [];
  }

  const details = Array.isArray(error.details) ? error.details : [];

  return [
    error.type,
    error.code,
    error.status,
    ...details.map((detail) => (isRecord(detail) ? detail.reason : undefined)),
  ]
    .filter((word) => typeof word === "string")
    .map((word) => word.toLowerCase());
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// What a provider's answer means, from its HTTP status and the words of its
// error body. The same reading serves a request that was refused and a stream
// that broke off halfway.
function classifyResponse(
  status: number | undefined,
  words: string[],
): AiErrorCode {
  const has = (set: Set<string>) => words.some((word) => set.has(word));

  // Checked before the status: OpenAI reports an empty balance as 429, the
  // status of a rate limit, and Google reports a bad key as 400.
  if (
    status === 402 ||
    has(QUOTA) ||
    words.some((word) => word.endsWith("spend_limit_exceeded"))
  ) {
    return "quota";
  }

  if (status === 401 || status === 403 || has(INVALID_KEY)) {
    return "invalid_key";
  }

  if (status === 404 || has(NOT_FOUND)) {
    return "model_not_found";
  }

  if (status === 429 || has(RATE_LIMIT)) {
    return "rate_limit";
  }

  if (status === 408 || status === 504) {
    return "timeout";
  }

  // No status at all means the request never got an answer.
  if (status === undefined || status >= 500 || has(OVERLOADED)) {
    return "unavailable";
  }

  // The request itself was refused, so sending it again will not help. The
  // requests here have a fixed shape, which leaves the model id as the usual
  // cause: DeepSeek answers an id it does not know with a 400 and no word that
  // tells it from any other bad request (seen on 2026-10-12).
  if (status === 400 || status === 422) {
    return "rejected";
  }

  return "unknown";
}

// The AI SDK's reason for a reply that was cut off, not finished.
export const isLengthFinish = (finishReason: string | undefined) =>
  finishReason === "length";

// The finish reason a caller attached to what it threw, when it threw a partial
// answer instead of an error.
function failureFinishReason(error: unknown): string | undefined {
  if (!isRecord(error) || !("finishReason" in error)) {
    return undefined;
  }

  const { finishReason } = error;

  return typeof finishReason === "string" ? finishReason : undefined;
}

export function classifyAiError(error: unknown): AiErrorCode {
  // Retries exhausted: the last attempt says why.
  if (RetryError.isInstance(error)) {
    return classifyAiError(error.lastError);
  }

  if (error instanceof AiConfigError) {
    return error.reason === "secret" ? "server_not_ready" : "unreadable_key";
  }

  if (APICallError.isInstance(error)) {
    return classifyResponse(error.statusCode, errorWords(error.data));
  }

  // A stream that started and then failed: the provider reports it in the
  // stream, with the same words and no HTTP response of its own.
  if (StreamProviderError.isInstance(error)) {
    return classifyResponse(error.statusCode, [
      ...[error.type, error.code]
        .filter((word) => typeof word === "string")
        .map((word) => word.toLowerCase()),
      ...errorWords(error.data),
      ...errorWords({ error: error.data }),
    ]);
  }

  if (
    NoObjectGeneratedError.isInstance(error) ||
    NoOutputGeneratedError.isInstance(error) ||
    NoTranscriptGeneratedError.isInstance(error)
  ) {
    return "bad_output";
  }

  if (error instanceof Error) {
    // AbortSignal.timeout() rejects with a TimeoutError.
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return "timeout";
    }

    // fetch() itself failing: DNS, connection reset.
    if (error.name === "TypeError") {
      return "unavailable";
    }
  }

  return "unknown";
}

// Turns a failed AI call into what the user reads, and leaves one line in the
// server log. The error itself is never logged: it carries the request body
// (the user's answer) and a provider message that can quote the key.
//
// A call that came back with `finishReason` "length" was cut off by the
// provider's own limit (a free plan's daily tokens, say) or by
// maxOutputTokens. The SDK raises that only when nothing came out, so a caller
// that refuses a partial answer passes { finishReason } here, with or without
// an error beside it.
export function reportAiError(
  error: unknown,
  context: {
    where: string;
    provider?: AiProvider;
    finishReason?: string;
  } = { where: "unknown" },
): { code: AiErrorCode; message: string } {
  const finishReason =
    context.finishReason ?? (failureFinishReason(error) || undefined);
  const code = isLengthFinish(finishReason)
    ? "token_limit"
    : classifyAiError(error);
  const last = RetryError.isInstance(error) ? error.lastError : error;

  console.error("[ai]", {
    where: context.where,
    code,
    provider: context.provider,
    status:
      APICallError.isInstance(last) || StreamProviderError.isInstance(last)
        ? last.statusCode
        : undefined,
  });

  return { code, message: AI_ERROR_MESSAGES[code] };
}
