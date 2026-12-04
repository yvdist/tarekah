import { z } from "zod";
import {
  AI_PROVIDERS,
  PRACTICE_INTERVIEW_TYPES,
  PRACTICE_LANGUAGES,
  PRACTICE_LEVELS,
  PRACTICE_TONES,
} from "@/db/schema/enum-values";
import { optionalId, optionalText } from "@/lib/form-schemas";
import { CONTROL_KINDS, SIMULATION_DURATIONS } from "./simulation";

// Long enough for a five-minute spoken answer written out, short enough to
// keep one request to the user's provider small.
export const ANSWER_MAX_LENGTH = 6000;
export const SCRATCHPAD_MAX_LENGTH = 4000;

export const practiceLanguageSchema = z.enum(PRACTICE_LANGUAGES);

const answerText = z
  .string()
  .trim()
  .min(1, "Tulis jawabanmu dulu")
  .max(ANSWER_MAX_LENGTH, `Maksimal ${ANSWER_MAX_LENGTH} karakter`);

// A recorded answer, on its way to being transcribed. Three minutes is longer
// than a good answer runs; the size is what the server can actually check, and
// leaves room for a browser that records above the bitrate it was asked for.
export const RECORDING_MAX_SECONDS = 180;
export const RECORDING_MAX_BYTES = 1_500_000;

export const recordingSchema = z.object({
  language: practiceLanguageSchema,
  // The client's own count, with slack for a timer that fires late.
  seconds: z.coerce
    .number()
    .positive()
    .max(RECORDING_MAX_SECONDS + 5),
  audio: z
    .instanceof(Blob)
    .refine((audio) => audio.size > 0)
    .refine((audio) => audio.size <= RECORDING_MAX_BYTES),
});

// One attempt at one question.
export const drillAnswerSchema = z.object({
  questionId: z.uuid(),
  answer: answerText,
  language: practiceLanguageSchema,
});

export type DrillAnswerInput = z.input<typeof drillAnswerSchema>;

export const sessionIdSchema = z.uuid();

// What an answer can be sharpened on.
export const FEEDBACK_ASPECTS = [
  "structure",
  "specificity",
  "relevance",
  "technical_clarity",
  "conciseness",
] as const;

export type FeedbackAspect = (typeof FEEDBACK_ASPECTS)[number];

// The shape the model answers in. Every field is required and none is bounded:
// the providers' strict structured output accepts neither optional properties
// nor length limits. There is no score, and there must never be one.
export const feedbackSchema = z.object({
  strengths: z.array(z.string()),
  improvements: z.array(
    z.object({ aspect: z.enum(FEEDBACK_ASPECTS), note: z.string() }),
  ),
  improvedAnswer: z.string(),
  followUpQuestion: z.string(),
});

export type Feedback = z.infer<typeof feedbackSchema>;

// What practice_turns.feedback holds: the feedback and what produced it. Read
// back through this schema, since jsonb is untyped.
export const storedFeedbackSchema = z.object({
  promptVersion: z.string(),
  provider: z.enum(AI_PROVIDERS),
  model: z.string(),
  result: feedbackSchema,
});

export type StoredFeedback = z.infer<typeof storedFeedbackSchema>;

// The settings a simulation starts with.
export const simulationSettingsSchema = z.object({
  applicationId: optionalId,
  documentId: optionalId.optional().transform((value) => value ?? null),
  interviewType: z.enum(PRACTICE_INTERVIEW_TYPES),
  level: z.enum(PRACTICE_LEVELS),
  language: practiceLanguageSchema,
  tone: z.enum(PRACTICE_TONES),
  duration: z.enum(SIMULATION_DURATIONS),
  targetRole: optionalText(120)
    .optional()
    .transform((value) => value ?? null),
  focusTopics: optionalText(500)
    .optional()
    .transform((value) => value ?? null),
  timedMode: z.boolean().optional().default(false),
  showReadinessSignal: z.boolean().optional().default(false),
});

export type SimulationSettingsInput = z.input<typeof simulationSettingsSchema>;
export type SimulationSettings = z.output<typeof simulationSettingsSchema>;

// The answer box of a simulation.
export const simulationAnswerSchema = z.object({
  text: answerText,
  scratchpad: optionalText(SCRATCHPAD_MAX_LENGTH)
    .optional()
    .transform((value) => value ?? null),
});

export type SimulationAnswerInput = z.input<typeof simulationAnswerSchema>;
export type SimulationAnswerValues = z.output<typeof simulationAnswerSchema>;

// What the candidate sends in a simulation: an answer, or one of the two
// phrases, whose text the server writes itself.
export const simulationTurnSchema = z.discriminatedUnion("kind", [
  simulationAnswerSchema.extend({
    sessionId: sessionIdSchema,
    kind: z.literal("answer"),
  }),
  z.object({ sessionId: sessionIdSchema, kind: z.enum(CONTROL_KINDS) }),
]);

export type SimulationTurnInput = z.input<typeof simulationTurnSchema>;

// What produced an interviewer's turn. It lives in practice_turns.feedback,
// the one jsonb column a turn has.
export const turnOriginSchema = z.object({
  promptVersion: z.string(),
  provider: z.enum(AI_PROVIDERS),
  model: z.string(),
});

export type TurnOrigin = z.infer<typeof turnOriginSchema>;

// The adaptive interview plan generated at the start of a session.
// Strict Output.object shape: no .optional(), no length bounds.
export const blueprintSegmentSchema = z.object({
  title: z.string(),
  objective: z.string(),
  targetTurns: z.number(),
  resumeProbes: z.array(z.string()),
});

export const blueprintSchema = z.object({
  segments: z.array(blueprintSegmentSchema),
});

export type BlueprintSegment = z.infer<typeof blueprintSegmentSchema>;
export type InterviewBlueprint = z.infer<typeof blueprintSchema>;

export const storedBlueprintSchema = z.object({
  promptVersion: z.string(),
  provider: z.enum(AI_PROVIDERS),
  model: z.string(),
  result: blueprintSchema,
});

export type StoredBlueprint = z.infer<typeof storedBlueprintSchema>;

export const RUBRIC_DIMENSIONS = [
  "communication",
  "structure_star",
  "domain_depth",
  "cv_jd_alignment",
  "problem_solving",
] as const;

export type RubricDimension = (typeof RUBRIC_DIMENSIONS)[number];

export const RUBRIC_RATINGS = ["needs_work", "solid", "strong"] as const;

export type RubricRating = (typeof RUBRIC_RATINGS)[number];

export const READINESS_SIGNALS = [
  "not_ready_yet",
  "borderline",
  "ready",
  "strong_fit",
] as const;

export type ReadinessSignal = (typeof READINESS_SIGNALS)[number];

const simulationSummaryV1Schema = z.object({
  overallStrengths: z.array(z.string()),
  focusAreas: z.array(
    z.object({ aspect: z.enum(FEEDBACK_ASPECTS), note: z.string() }),
  ),
  perQuestion: z.array(
    z.object({
      question: z.string(),
      note: z.string(),
      improvedAnswerHint: z.string(),
    }),
  ),
  extractedQuestions: z.array(z.string()),
  storySuggestions: z.array(
    z.object({
      question: z.string(),
      storyId: z.string().nullable(),
      suggestion: z.string(),
    }),
  ),
});

// The closing summary of a simulation, as the model answers it. Required and
// unbounded like feedbackSchema, for the same reason; `storyId` is nullable
// rather than optional. No numeric score.
export const simulationSummarySchema = simulationSummaryV1Schema.extend({
  rubric: z.array(
    z.object({
      dimension: z.enum(RUBRIC_DIMENSIONS),
      rating: z.enum(RUBRIC_RATINGS),
      evidence: z.string(),
      nextStep: z.string(),
    }),
  ),
  blindSpots: z.array(z.string()),
  readinessSignal: z.enum(READINESS_SIGNALS),
  readinessNote: z.string(),
});

export type SimulationSummary = z.infer<typeof simulationSummarySchema>;

export type NormalizedSimulationSummary = Omit<
  SimulationSummary,
  "readinessSignal"
> & {
  readinessSignal: ReadinessSignal | null;
};

const normalizedSummaryResultSchema = z
  .union([simulationSummarySchema, simulationSummaryV1Schema])
  .transform((result): NormalizedSimulationSummary =>
    "rubric" in result
      ? result
      : {
          ...result,
          rubric: [],
          blindSpots: [],
          readinessSignal: null,
          readinessNote: "",
        },
  );

// What practice_sessions.summary holds (supports both v1 and v2 summaries).
export const storedSummarySchema = z.object({
  promptVersion: z.string(),
  provider: z.enum(AI_PROVIDERS),
  model: z.string(),
  result: normalizedSummaryResultSchema,
});

export type StoredSummary = z.infer<typeof storedSummarySchema>;

export const summaryIndexSchema = z.int().min(0).max(999);

export const summaryIndexesSchema = z
  .array(summaryIndexSchema)
  .min(1, "Pilih setidaknya satu pertanyaan")
  .max(100);

export const realtimeTurnInputSchema = z.object({
  position: z.int().min(0).max(200),
  role: z.enum(["interviewer", "candidate"]),
  content: z
    .string()
    .trim()
    .min(1, "Isi percakapan tidak boleh kosong")
    .max(ANSWER_MAX_LENGTH),
  scratchpad: z
    .string()
    .trim()
    .max(SCRATCHPAD_MAX_LENGTH)
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null)),
});

export const syncRealtimeTurnsSchema = z.object({
  sessionId: sessionIdSchema,
  turns: z.array(realtimeTurnInputSchema).min(1).max(60),
  provider: z.enum(["google", "openai"]).optional(),
  modelId: z.string().trim().min(1).max(120).optional(),
});
