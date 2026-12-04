import { simulateReadableStream } from "ai";
import {
  MockLanguageModelV4,
  MockSpeechModelV4,
  MockTranscriptionModelV4,
} from "ai/test";

// Stands in for a provider when AI_FAKE_PROVIDER=1, which only the end-to-end
// tests set: they cannot call a real API. It answers a structured-output call
// with the feedback below, a streamed call with the interviewer's next line,
// and anything else with "ok". A recording is always heard as FAKE_TRANSCRIPT.
export const FAKE_FEEDBACK = {
  strengths: [
    "Jawabanmu langsung menyebut situasi dan peranmu di dalamnya.",
    "Ada hasil yang bisa diukur di akhir cerita.",
  ],
  improvements: [
    {
      aspect: "structure",
      note: "Pisahkan apa yang kamu putuskan dari apa yang dikerjakan tim.",
    },
    {
      aspect: "conciseness",
      note: "Latar belakangnya bisa diringkas jadi satu kalimat.",
    },
  ],
  improvedAnswer:
    "Waktu itu sistem kami lambat di jam sibuk. Saya mengusulkan pemindahan bertahap, memimpin migrasinya, dan waktu respons turun setengahnya.",
  followUpQuestion: "Apa yang akan kamu lakukan berbeda kalau mengulanginya?",
};

// The closing summary of a simulation. It points at no story: the fake does
// not know which ones the user has.
export const FAKE_SUMMARY = {
  overallStrengths: [
    "Kamu menjawab dengan runtut dan tidak terburu-buru.",
    "Contoh yang kamu pilih dekat dengan pekerjaan yang dilamar.",
  ],
  focusAreas: [
    {
      aspect: "specificity",
      note: "Sebut satu angka atau hasil nyata di tiap cerita.",
    },
  ],
  perQuestion: [
    {
      question: "Boleh ceritakan sedikit tentang dirimu?",
      note: "Pembukaannya jelas, tapi belum menyebut kenapa kamu melamar.",
      improvedAnswerHint:
        "Tutup dengan satu kalimat yang menghubungkan pengalamanmu ke posisi ini.",
    },
  ],
  extractedQuestions: [
    "Boleh ceritakan sedikit tentang dirimu dan pekerjaanmu sekarang?",
    "Bagian mana dari pekerjaanmu yang paling kamu banggakan?",
  ],
  storySuggestions: [
    {
      question: "Bagian mana dari pekerjaanmu yang paling kamu banggakan?",
      storyId: null,
      suggestion:
        "Tulis satu cerita tentang hasil kerja yang paling kamu banggakan.",
    },
  ],
  rubric: [
    {
      dimension: "communication",
      rating: "solid",
      evidence: "Penjelasan awal sudah jelas dan runtut.",
      nextStep: "Ringkas konteks awal agar langsung ke inti kontribusi.",
    },
    {
      dimension: "structure_star",
      rating: "needs_work",
      evidence: "Bagian hasil terukur belum disebutkan di akhir cerita.",
      nextStep: "Tutup setiap cerita dengan dampak atau metrik nyata.",
    },
  ],
  blindSpots: [
    "Belum membahas bagaimana menangani kegagalan atau rollback di produksi.",
  ],
  readinessSignal: "borderline",
  readinessNote:
    "Alur cerita sudah baik, tinggal menambahkan metrik hasil agar lebih meyakinkan.",
};

export const FAKE_BLUEPRINT = {
  segments: [
    {
      title: "Pembukaan & Latar Belakang",
      objective: "Memahami peran terkini dan motivasi kandidat.",
      targetTurns: 2,
      resumeProbes: [],
    },
    {
      title: "Pendalaman Proyek",
      objective: "Menggali keputusan teknis dan dampak nyata.",
      targetTurns: 3,
      resumeProbes: [],
    },
  ],
};

// What the interviewer says in a simulation, one line per turn. The line is
// picked by how many times the interviewer has spoken, so a session reads the
// same on every run.
export const FAKE_INTERVIEWER_LINES = [
  "Terima kasih sudah meluangkan waktu. Boleh ceritakan sedikit tentang dirimu dan pekerjaanmu sekarang?",
  "Menarik. Bagian mana dari pekerjaan itu yang paling kamu banggakan?",
  "Baik. Ceritakan satu keputusan teknis yang sulit dan bagaimana kamu mengambilnya.",
  "Saya mengerti. Ada yang ingin kamu tanyakan ke kami?",
  "Terima kasih, itu saja dari saya. Senang berbincang denganmu.",
];

const FAKE_USAGE = {
  inputTokens: {
    total: 1,
    noCache: 1,
    cacheRead: undefined,
    cacheWrite: undefined,
  },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

export const FAKE_PARSED_JOB = {
  companyName: "Arunika Labs",
  position: "Backend Engineer",
  location: "Jakarta / Remote",
  workType: "remote" as const,
  salaryMin: 18_000_000,
  salaryMax: 24_000_000,
  source: "linkedin" as const,
  cleanedJobDescription: "Merancang API dan mengelola database PostgreSQL.",
};

export const FAKE_CV_MATCH = {
  alignedPoints: ["Pengalaman PostgreSQL selaras dengan kebutuhan tim."],
  gaps: [
    {
      topic: "Observability",
      detail: "Belum menyebut metrik atau distributed tracing di CV.",
    },
  ],
  cvRefinements: ["Tambahkan dampak latensi dari optimasi query yang dibuat."],
  recommendedInterviewTopics: "Observability, optimasi query PostgreSQL",
};

// The structured calls are told apart by the shape they ask for.
const asksForSummary = (schema: unknown) =>
  JSON.stringify(schema ?? {}).includes('"overallStrengths"');

const asksForBlueprint = (schema: unknown) =>
  JSON.stringify(schema ?? {}).includes('"segments"');

const asksForParsedJob = (schema: unknown) =>
  JSON.stringify(schema ?? {}).includes('"cleanedJobDescription"');

const asksForCvMatch = (schema: unknown) =>
  JSON.stringify(schema ?? {}).includes('"alignedPoints"');

// Long enough between words for a test to see the text arrive in pieces.
const FAKE_WORD_DELAY_MS = 20;

export function createFakeModel(modelId: string) {
  return new MockLanguageModelV4({
    provider: "fake",
    modelId,
    doStream: async ({ prompt }) => {
      const spoken = prompt.filter(
        (message) => message.role === "assistant",
      ).length;
      const line =
        FAKE_INTERVIEWER_LINES[spoken % FAKE_INTERVIEWER_LINES.length];

      return {
        stream: simulateReadableStream({
          chunkDelayInMs: FAKE_WORD_DELAY_MS,
          chunks: [
            { type: "stream-start" as const, warnings: [] },
            { type: "text-start" as const, id: "text-1" },
            ...line.split(/(?<= )/).map((delta) => ({
              type: "text-delta" as const,
              id: "text-1",
              delta,
            })),
            { type: "text-end" as const, id: "text-1" },
            {
              type: "finish" as const,
              finishReason: { unified: "stop" as const, raw: undefined },
              usage: FAKE_USAGE,
            },
          ],
        }),
      };
    },
    doGenerate: async ({ responseFormat }) => ({
      content: [
        {
          type: "text",
          text:
            responseFormat?.type === "json"
              ? JSON.stringify(
                  asksForBlueprint(responseFormat.schema)
                    ? FAKE_BLUEPRINT
                    : asksForSummary(responseFormat.schema)
                      ? FAKE_SUMMARY
                      : asksForParsedJob(responseFormat.schema)
                        ? FAKE_PARSED_JOB
                        : asksForCvMatch(responseFormat.schema)
                          ? FAKE_CV_MATCH
                          : FAKE_FEEDBACK,
                )
              : "ok",
        },
      ],
      finishReason: { unified: "stop", raw: undefined },
      usage: FAKE_USAGE,
      warnings: [],
    }),
  });
}

// What every recording says, whatever is in it.
export const FAKE_TRANSCRIPT =
  "Saya memimpin migrasi basis data tanpa downtime.";

export function createFakeTranscriptionModel(modelId: string) {
  return new MockTranscriptionModelV4({
    provider: "fake",
    modelId,
    doGenerate: async () => ({
      text: FAKE_TRANSCRIPT,
      segments: [],
      language: undefined,
      durationInSeconds: undefined,
      warnings: [],
      response: { timestamp: new Date(), modelId },
    }),
  });
}

export function createFakeSpeechModel(modelId: string) {
  return new MockSpeechModelV4({
    provider: "fake",
    modelId,
    doGenerate: async () => ({
      audio: new Uint8Array([0x49, 0x44, 0x33]),
      warnings: [],
      response: { timestamp: new Date(), modelId },
    }),
  });
}
