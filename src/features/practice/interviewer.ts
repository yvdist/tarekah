import { NoOutputGeneratedError, streamText } from "ai";
import { isLengthFinish, reportAiError } from "@/features/ai/errors";
import type { ResolvedModel } from "@/features/ai/model";
import { AI_PROVIDER_OPTIONS } from "@/features/ai/provider-options";
import type { Database } from "@/features/questions/data";
import {
  activeSegmentForAnswer,
  generateInterviewBlueprint,
} from "./blueprint";
import {
  appendInterviewerTurn,
  findApplicationContext,
  findDocumentContent,
  findSimulation,
  saveSimulationBlueprint,
} from "./data";
import { BLUEPRINT_PROMPT_VERSION } from "./prompts/blueprint";
import {
  buildInterviewerPrompt,
  INTERVIEWER_PROMPT_VERSION,
} from "./prompts/interviewer";
import { storedBlueprintSchema } from "./schemas";
import { countAnswers, isStale, nextStep } from "./simulation";

// Shorter than the page's maxDuration. A reply is a few sentences, so a
// provider that has not started within the first limit is not going to.
const REPLY_TIMEOUT = { totalMs: 45_000, firstChunkMs: 20_000 };

// A reply is short; the rest is slack for models that spend output tokens on
// thinking.
const REPLY_MAX_OUTPUT_TOKENS = 1500;

export type SavedTurn = { id: string; position: number; content: string };

export type ReplyEvent =
  | { type: "delta"; text: string }
  // The reply is saved. `closed` when it ended the session.
  | { type: "done"; turn: SavedTurn; closed: boolean }
  // Another request saved this turn first; what was written here is dropped.
  | { type: "superseded" }
  // Nothing was saved. The message is ready to show.
  | { type: "error"; message: string };

export type PendingTurn = {
  sessionId: string;
  position: number;
  closes: boolean;
  prompt: ReturnType<typeof buildInterviewerPrompt>;
};

// Works out what the interviewer says next, from the database alone: the
// session, everything said so far and the job it is for. Nothing here comes
// from the client.
export async function prepareInterviewerTurn(
  db: Database,
  userId: string,
  sessionId: string,
  now: number,
): Promise<
  | { status: "not_found" }
  // Over, or left alone for too long.
  | { status: "closed" }
  // The candidate speaks next: there is nothing to reply to.
  | { status: "idle" }
  | { status: "ready"; turn: PendingTurn }
> {
  const session = await findSimulation(db, userId, sessionId);

  if (!session) {
    return { status: "not_found" };
  }

  if (
    session.status !== "in_progress" ||
    isStale(session.lastActivityAt, now)
  ) {
    return { status: "closed" };
  }

  const step = nextStep(session.maxTurns, session.turns);

  if (step.actor === "none") {
    return { status: "closed" };
  }

  if (step.actor === "candidate") {
    return { status: "idle" };
  }

  const parsedBlueprint = storedBlueprintSchema.safeParse(session.blueprint);
  const blueprint = parsedBlueprint.success
    ? parsedBlueprint.data.result
    : null;
  const active = activeSegmentForAnswer(blueprint, countAnswers(session.turns));
  const [application, doc] = await Promise.all([
    session.applicationId
      ? findApplicationContext(db, userId, session.applicationId, now)
      : null,
    session.documentId
      ? findDocumentContent(db, userId, session.documentId)
      : null,
  ]);

  return {
    status: "ready",
    turn: {
      sessionId,
      position: session.turns.length,
      closes: step.phase === "closing",
      prompt: buildInterviewerPrompt({
        interviewType: session.interviewType,
        level: session.level,
        tone: session.tone,
        language: session.language,
        application,
        resume: doc?.content ?? null,
        targetRole: session.targetRole,
        focusTopics: session.focusTopics,
        activeSegment: active
          ? {
              index: active.index,
              total: active.total,
              title: active.segment.title,
              objective: active.segment.objective,
              resumeProbes: active.segment.resumeProbes,
            }
          : null,
        turns: session.turns,
        step,
      }),
    },
  };
}

// Best-effort blueprint creation on the opening turn. Never blocks the interview
// if the provider fails or times out.
export async function ensureSessionBlueprint(
  db: Database,
  userId: string,
  sessionId: string,
  resolved: ResolvedModel,
  now: number,
): Promise<void> {
  const session = await findSimulation(db, userId, sessionId);

  if (
    !session ||
    session.status !== "in_progress" ||
    session.turns.length > 0 ||
    session.blueprint !== null
  ) {
    return;
  }

  try {
    const [application, doc] = await Promise.all([
      session.applicationId
        ? findApplicationContext(db, userId, session.applicationId, now)
        : null,
      session.documentId
        ? findDocumentContent(db, userId, session.documentId)
        : null,
    ]);

    const result = await generateInterviewBlueprint({
      model: resolved.model,
      interviewType: session.interviewType,
      level: session.level,
      language: session.language,
      maxTurns: session.maxTurns,
      targetRole: session.targetRole,
      focusTopics: session.focusTopics,
      application,
      resume: doc?.content ?? null,
    });

    if (result.segments.length > 0) {
      await saveSimulationBlueprint(db, userId, sessionId, {
        promptVersion: BLUEPRINT_PROMPT_VERSION,
        provider: resolved.provider,
        model: resolved.modelId,
        result,
      });
    }
  } catch (error) {
    reportAiError(error, {
      where: "simulation_blueprint",
      provider: resolved.provider,
    });
  }
}

const aborted = () =>
  Object.assign(new Error("The reply was aborted"), { name: "AbortError" });

// Streams one turn of the interviewer and saves it once it is whole. A reply
// that fails partway is not saved: the session stays where it was and the
// same turn can be asked for again. One cut off at the token limit is not
// saved either, whatever came out of it. The SDK's error never leaves this
// function; reportAiError turns it into a message and a line of log.
export async function* streamInterviewerTurn(
  db: Database,
  userId: string,
  pending: PendingTurn,
  { model, provider, modelId }: ResolvedModel,
): AsyncGenerator<ReplyEvent> {
  let failure: unknown;
  let finishReason: string | undefined;
  let text = "";

  try {
    const result = streamText({
      model,
      ...pending.prompt,
      providerOptions: AI_PROVIDER_OPTIONS,
      maxOutputTokens: REPLY_MAX_OUTPUT_TOKENS,
      maxRetries: 1,
      timeout: REPLY_TIMEOUT,
      // Without a handler the SDK prints the error itself, and that error
      // carries the request body.
      onError: ({ error }) => {
        failure ??= error;
      },
    });

    for await (const part of result.stream) {
      if (part.type === "text-delta") {
        text += part.text;
        yield { type: "delta", text: part.text };
      } else if (part.type === "finish") {
        finishReason = part.finishReason;
      } else if (part.type === "error") {
        failure ??= part.error;
      } else if (part.type === "abort") {
        failure ??= aborted();
      }
    }
  } catch (error) {
    failure ??= error;
  }

  const content = text.trim();

  if (!failure && isLengthFinish(finishReason)) {
    yield {
      type: "error",
      message: reportAiError(undefined, {
        where: "simulation_reply",
        provider,
        finishReason,
      }).message,
    };

    return;
  }

  if (!failure && content === "") {
    failure = new NoOutputGeneratedError();
  }

  if (failure) {
    yield {
      type: "error",
      message: reportAiError(failure, { where: "simulation_reply", provider })
        .message,
    };

    return;
  }

  const turn = await appendInterviewerTurn(db, userId, pending.sessionId, {
    position: pending.position,
    content,
    origin: {
      promptVersion: INTERVIEWER_PROMPT_VERSION,
      provider,
      model: modelId,
    },
    closes: pending.closes,
  });

  yield turn
    ? { type: "done", turn, closed: pending.closes }
    : { type: "superseded" };
}
