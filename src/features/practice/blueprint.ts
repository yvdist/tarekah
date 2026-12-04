import { generateText, type LanguageModel, Output } from "ai";
import { isLengthFinish } from "@/features/ai/errors";
import { AI_PROVIDER_OPTIONS } from "@/features/ai/provider-options";
import {
  type BlueprintContext,
  buildBlueprintPrompt,
} from "./prompts/blueprint";
import {
  type BlueprintSegment,
  blueprintSchema,
  type InterviewBlueprint,
} from "./schemas";

const BLUEPRINT_TIMEOUT_MS = 20_000;
const BLUEPRINT_MAX_OUTPUT_TOKENS = 1500;
const MAX_SEGMENTS = 4;
const MAX_PROBES_PER_SEGMENT = 3;

export async function generateInterviewBlueprint({
  model,
  ...context
}: BlueprintContext & {
  model: LanguageModel;
}): Promise<InterviewBlueprint> {
  const { instructions, prompt } = buildBlueprintPrompt(context);
  const { output, finishReason } = await generateText({
    model,
    instructions,
    prompt,
    output: Output.object({ schema: blueprintSchema }),
    providerOptions: AI_PROVIDER_OPTIONS,
    maxOutputTokens: BLUEPRINT_MAX_OUTPUT_TOKENS,
    maxRetries: 0,
    timeout: BLUEPRINT_TIMEOUT_MS,
  });

  if (isLengthFinish(finishReason)) {
    throw { finishReason };
  }

  return tidyBlueprint(output);
}

export function tidyBlueprint(
  blueprint: InterviewBlueprint,
): InterviewBlueprint {
  const segments = blueprint.segments
    .map((segment) => ({
      title: segment.title.trim().slice(0, 120),
      objective: segment.objective.trim().slice(0, 300),
      targetTurns: Math.max(1, Math.min(Math.round(segment.targetTurns), 10)),
      resumeProbes: segment.resumeProbes
        .map((probe) => probe.trim().slice(0, 200))
        .filter((probe) => probe !== "")
        .slice(0, MAX_PROBES_PER_SEGMENT),
    }))
    .filter((segment) => segment.title !== "" && segment.objective !== "")
    .slice(0, MAX_SEGMENTS);

  return { segments };
}

export function activeSegmentForAnswer(
  blueprint: InterviewBlueprint | null,
  answerCount: number,
): { index: number; total: number; segment: BlueprintSegment } | null {
  if (!blueprint || blueprint.segments.length === 0) {
    return null;
  }

  let cursor = 0;

  for (let i = 0; i < blueprint.segments.length; i++) {
    const segment = blueprint.segments[i];
    cursor += segment.targetTurns;

    if (answerCount < cursor) {
      return {
        index: i,
        total: blueprint.segments.length,
        segment,
      };
    }
  }

  const lastIndex = blueprint.segments.length - 1;

  return {
    index: lastIndex,
    total: blueprint.segments.length,
    segment: blueprint.segments[lastIndex],
  };
}
