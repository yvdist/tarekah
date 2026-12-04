import { generateText, type LanguageModel, Output } from "ai";
import { z } from "zod";
import { JOB_SOURCES, WORK_TYPES } from "@/db/schema/enum-values";
import { isLengthFinish } from "@/features/ai/errors";
import { AI_PROVIDER_OPTIONS } from "@/features/ai/provider-options";
import { buildParseJobPrompt } from "./prompts/parse-job";

const PARSE_TIMEOUT_MS = 25_000;
const PARSE_MAX_OUTPUT_TOKENS = 2500;
const JOB_DESCRIPTION_MAX = 20_000;

// Strict Output.object shape: no .optional(), no length bounds.
export const parsedJobSchema = z.object({
  companyName: z.string().nullable(),
  position: z.string().nullable(),
  location: z.string().nullable(),
  workType: z.enum(WORK_TYPES).nullable(),
  salaryMin: z.number().nullable(),
  salaryMax: z.number().nullable(),
  source: z.enum(JOB_SOURCES).nullable(),
  cleanedJobDescription: z.string(),
});

export type ParsedJob = z.infer<typeof parsedJobSchema>;

export async function parseJobPosting({
  model,
  rawText,
}: {
  model: LanguageModel;
  rawText: string;
}): Promise<ParsedJob> {
  const { instructions, prompt } = buildParseJobPrompt(rawText);
  const { output, finishReason } = await generateText({
    model,
    instructions,
    prompt,
    output: Output.object({ schema: parsedJobSchema }),
    providerOptions: AI_PROVIDER_OPTIONS,
    maxOutputTokens: PARSE_MAX_OUTPUT_TOKENS,
    maxRetries: 0,
    timeout: PARSE_TIMEOUT_MS,
  });

  if (isLengthFinish(finishReason)) {
    throw { finishReason };
  }

  return tidyParsedJob(output);
}

const cleanText = (value: string | null, max: number) => {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();

  return trimmed === "" ? null : trimmed.slice(0, max);
};

const cleanSalary = (value: number | null) => {
  if (value === null || !Number.isFinite(value) || value < 0) {
    return null;
  }

  return Math.round(value);
};

export function tidyParsedJob(parsed: ParsedJob): ParsedJob {
  const salaryMin = cleanSalary(parsed.salaryMin);
  let salaryMax = cleanSalary(parsed.salaryMax);

  if (salaryMin !== null && salaryMax !== null && salaryMax < salaryMin) {
    salaryMax = salaryMin;
  }

  return {
    companyName: cleanText(parsed.companyName, 200),
    position: cleanText(parsed.position, 200),
    location: cleanText(parsed.location, 200),
    workType: parsed.workType,
    salaryMin,
    salaryMax,
    source: parsed.source,
    cleanedJobDescription: parsed.cleanedJobDescription
      .trim()
      .slice(0, JOB_DESCRIPTION_MAX),
  };
}
