import { generateText, type LanguageModel, Output } from "ai";
import { z } from "zod";
import { AI_PROVIDERS } from "@/db/schema/enum-values";
import { isLengthFinish } from "@/features/ai/errors";
import { AI_PROVIDER_OPTIONS } from "@/features/ai/provider-options";
import { buildCvMatchPrompt } from "./prompts/cv-match";

const MATCH_TIMEOUT_MS = 35_000;
const MATCH_MAX_OUTPUT_TOKENS = 2500;
const MAX_ALIGNED = 6;
const MAX_GAPS = 5;
const MAX_REFINEMENTS = 5;

// Strict Output.object shape: no .optional(), no length bounds.
export const cvMatchSchema = z.object({
  alignedPoints: z.array(z.string()),
  gaps: z.array(
    z.object({
      topic: z.string(),
      detail: z.string(),
    }),
  ),
  cvRefinements: z.array(z.string()),
  recommendedInterviewTopics: z.string(),
});

export type CvMatchResult = z.infer<typeof cvMatchSchema>;

export const storedCvAnalysisSchema = z.object({
  promptVersion: z.string(),
  provider: z.enum(AI_PROVIDERS),
  model: z.string(),
  documentId: z.uuid(),
  analyzedAt: z.string(),
  result: cvMatchSchema,
});

export type StoredCvAnalysis = z.infer<typeof storedCvAnalysisSchema>;

export async function analyzeCvMatch({
  model,
  position,
  companyName,
  jobDescription,
  resumeText,
}: {
  model: LanguageModel;
  position: string;
  companyName: string;
  jobDescription: string;
  resumeText: string;
}): Promise<CvMatchResult> {
  const { instructions, prompt } = buildCvMatchPrompt({
    position,
    companyName,
    jobDescription,
    resumeText,
  });
  const { output, finishReason } = await generateText({
    model,
    instructions,
    prompt,
    output: Output.object({ schema: cvMatchSchema }),
    providerOptions: AI_PROVIDER_OPTIONS,
    maxOutputTokens: MATCH_MAX_OUTPUT_TOKENS,
    maxRetries: 0,
    timeout: MATCH_TIMEOUT_MS,
  });

  if (isLengthFinish(finishReason)) {
    throw { finishReason };
  }

  return tidyCvMatch(output);
}

export function tidyCvMatch(result: CvMatchResult): CvMatchResult {
  return {
    alignedPoints: result.alignedPoints
      .map((item) => item.trim())
      .filter((item) => item !== "")
      .slice(0, MAX_ALIGNED),
    gaps: result.gaps
      .map((item) => ({
        topic: item.topic.trim().slice(0, 120),
        detail: item.detail.trim(),
      }))
      .filter((item) => item.topic !== "" && item.detail !== "")
      .slice(0, MAX_GAPS),
    cvRefinements: result.cvRefinements
      .map((item) => item.trim())
      .filter((item) => item !== "")
      .slice(0, MAX_REFINEMENTS),
    recommendedInterviewTopics: result.recommendedInterviewTopics
      .trim()
      .slice(0, 300),
  };
}
