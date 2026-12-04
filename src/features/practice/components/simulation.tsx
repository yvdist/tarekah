"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Panel } from "@/components/panel";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { PracticeSessionStatus } from "@/db/schema/enum-values";
import type { RealtimeProvider } from "@/features/ai/realtime";
import type { SpeechProvider } from "@/features/ai/speech";
import type { TranscriptionProvider } from "@/features/ai/transcription";
import { useAudioLevel } from "@/hooks/use-audio-level";
import { useInterviewerAudio } from "@/hooks/use-interviewer-audio";
import { useLocalCamera } from "@/hooks/use-local-camera";
import { readLocalFlag, useLocalFlag } from "@/hooks/use-local-flag";
import {
  type CompletedRealtimeTurn,
  useRealtimeInterviewer,
} from "@/hooks/use-realtime-interviewer";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { describedBy } from "@/lib/form-errors";
import {
  endSimulationSession,
  findStoredSummary,
  requestSimulationSummary,
  sendSimulationTurn,
  startRealtimeVoiceAction,
  streamInterviewerReply,
  syncRealtimeTurnsAction,
  synthesizeInterviewerTurn,
  type SummaryOutcome,
} from "../actions";
import { deriveInterviewerActivity, pickInterviewerPersona } from "../avatar";
import { activeSegmentForAnswer } from "../blueprint";
import type { SummaryView as Summary } from "../data";
import type { SimulationDetail } from "../queries";
import {
  ANSWER_MAX_LENGTH,
  type SimulationAnswerInput,
  type SimulationAnswerValues,
  simulationAnswerSchema,
} from "../schemas";
import {
  ABANDON_AFTER_HOURS,
  CONTROL_KINDS,
  CONTROL_PHRASES,
  type ControlKind,
  countAnswers,
  mergeTurns,
  nextStep,
} from "../simulation";
import {
  INTERVIEWER_HIDE_CAPTIONS_KEY,
  INTERVIEWER_ORB_MODE_KEY,
  INTERVIEWER_VOICE_KEY,
  SPEECH_LOCALES,
} from "../voice";
import { AiInvite } from "./ai-invite";
import { InterviewRoom } from "./interview-room";
import { SpokenDuration } from "./spoken-duration";
import { SummaryView } from "./summary-view";
import { Transcript, type TranscriptTurn } from "./transcript";
import { VoiceInput } from "./voice-input";

type Turn = TranscriptTurn & { id: string };

// Where the interviewer's turn stands.
type Reply =
  | { kind: "idle" }
  | { kind: "streaming"; text: string }
  | { kind: "error"; message: string }
  | { kind: "not_configured" };

// Where the summary stands: what the server answered, or what this page is
// doing about it.
type SummaryState =
  | SummaryOutcome
  | { status: "none" }
  | { status: "loading" }
  | { status: "error"; message: string };

const REPLY_FAILED_MESSAGE = "Balasan interviewer gagal dimuat. Coba lagi.";

const SUMMARY_FAILED_MESSAGE = "Ringkasan gagal diminta. Coba lagi.";

// One simulation: the conversation so far, whoever's turn it is, and the
// summary once it is over. The server decides whose turn it is and when the
// session ends; this reads that off the turns with the same rules and shows
// it. Every turn is saved before the next is asked for, so a reload, a closed
// tab or a provider that fails loses nothing.
export function Simulation({
  session,
  transcriptionProvider,
  speechProvider = null,
  realtimeProvider = null,
  summaryReady = false,
}: {
  session: SimulationDetail;
  // Whose key turns a recording into text where the browser cannot listen.
  transcriptionProvider: TranscriptionProvider | null;
  // Whose key synthesizes natural interviewer audio when available.
  speechProvider?: SpeechProvider | null;
  // Whose key enables full-duplex live voice-to-voice simulation.
  realtimeProvider?: RealtimeProvider | null;
  // The history says the session has its summary, which this page could not
  // read yet. Nothing is generated on the server while the page renders; this
  // asks for it instead, and the server returns the stored one when it is
  // there.
  summaryReady?: boolean;
}) {
  const id = useId();
  const router = useRouter();
  // Turns learned since the page was rendered: an answer just saved, a reply
  // just streamed.
  const [learned, setLearned] = useState<Turn[]>([]);
  const [reply, setReply] = useState<Reply>({ kind: "idle" });
  const [sending, setSending] = useState(false);
  const [endedAs, setEndedAs] = useState<PracticeSessionStatus | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [summary, setSummary] = useState<SummaryState>(
    session.summary
      ? { status: "ready", view: session.summary }
      : summaryReady
        ? { status: "loading" }
        : { status: "none" },
  );
  const [spoken, setSpoken] = useState("");
  const [listening, setListening] = useState(false);
  const [scratchpad, setScratchpad] = useState("");
  const [handsFree, setHandsFree] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [micTestActive, setMicTestActive] = useState(false);
  // How long the microphone was on: for the answer being given, and for the
  // one last sent.
  const [spokenSeconds, setSpokenSeconds] = useState(0);
  const [lastSpokenSeconds, setLastSpokenSeconds] = useState(0);
  const [readAloud, setReadAloud] = useLocalFlag(INTERVIEWER_VOICE_KEY);
  const [orbMode, setOrbMode] = useLocalFlag(INTERVIEWER_ORB_MODE_KEY);
  const [hideCaptions, setHideCaptions] = useLocalFlag(
    INTERVIEWER_HIDE_CAPTIONS_KEY,
  );
  const reducedMotion = useReducedMotion();
  const synthesis = useSpeechSynthesis(SPEECH_LOCALES[session.language]);
  const neuralAudio = useInterviewerAudio();
  const camera = useLocalCamera();
  const audioLevel = useAudioLevel(listening || micTestActive);
  const answerNext = useRef(false);
  const summaryPanel = useRef<HTMLDivElement>(null);
  const form = useForm<SimulationAnswerInput, unknown, SimulationAnswerValues>({
    resolver: zodResolver(simulationAnswerSchema),
    defaultValues: { text: "", scratchpad: "" },
  });
  const { errors } = form.formState;
  const answerText = useWatch({ control: form.control, name: "text" });
  const length = answerText.length;

  const turns = mergeTurns<Turn>(session.turns, learned);
  const step = nextStep(session.maxTurns, turns);
  const answers = countAnswers(turns);
  const activeSegment = activeSegmentForAnswer(session.blueprint, answers);
  const latestInterviewerTurn = [...turns]
    .reverse()
    .find((turn) => turn.role === "interviewer");

  const activeRealtimeMetaRef = useRef<{
    provider: RealtimeProvider;
    modelId: string;
  } | null>(null);
  const nextPositionRef = useRef(turns.length);
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (turns.length > nextPositionRef.current) {
      nextPositionRef.current = turns.length;
    }
  }, [turns.length]);

  const handleRealtimeTurn = useCallback(
    (turn: CompletedRealtimeTurn) => {
      const position = nextPositionRef.current;
      nextPositionRef.current = position + 1;

      setLearned((current) => [
        ...current,
        {
          id: `realtime-${position}`,
          position,
          role: turn.role,
          content: turn.content,
          scratchpad: turn.scratchpad ?? null,
        },
      ]);

      const meta = activeRealtimeMetaRef.current;
      syncQueueRef.current = syncQueueRef.current
        .then(async () => {
          const result = await syncRealtimeTurnsAction({
            sessionId: session.id,
            provider: meta?.provider,
            modelId: meta?.modelId,
            turns: [
              {
                position,
                role: turn.role,
                content: turn.content,
                scratchpad: turn.scratchpad ?? null,
              },
            ],
          });
          if (result.ok && result.data.inserted.length > 0) {
            const saved = result.data.inserted[0];
            setLearned((current) =>
              current.map((item) =>
                item.position === saved.position
                  ? {
                      id: saved.id,
                      position: saved.position,
                      role: saved.role,
                      content: saved.content,
                      scratchpad: saved.scratchpad,
                    }
                  : item,
              ),
            );
          }
        })
        .catch(() => {});
    },
    [session.id],
  );

  const realtime = useRealtimeInterviewer({
    onTurnCompleted: handleRealtimeTurn,
    onFallback: (reason) => {
      toast.error(reason);
    },
  });

  const stopInterviewerVoice = useCallback(() => {
    synthesis.cancel();
    neuralAudio.stop();
  }, [neuralAudio, synthesis]);

  useEffect(() => () => stopInterviewerVoice(), [stopInterviewerVoice]);

  const speakTurn = useCallback(
    async (turn: { id: string; content: string }) => {
      if (!readLocalFlag(INTERVIEWER_VOICE_KEY)) {
        return;
      }

      if (speechProvider) {
        try {
          const result = await synthesizeInterviewerTurn(session.id, turn.id);

          if (
            result.ok &&
            result.data.status === "ready" &&
            readLocalFlag(INTERVIEWER_VOICE_KEY)
          ) {
            const played = await neuralAudio.playBase64(
              result.data.audioBase64,
              result.data.mediaType,
            );
            if (played) {
              return;
            }
          }
        } catch {
          // Fall back to browser speechSynthesis cleanly.
        }
      }

      if (synthesis.available) {
        synthesis.speak(turn.content);
      }
    },
    [neuralAudio, session.id, speechProvider, synthesis],
  );
  // What is stored, here or a moment ago from here. A session left alone for
  // too long still reads "in progress" in the database: nothing more can be
  // said in it, but it can be ended.
  const status = endedAs ?? session.stored;
  const stale =
    endedAs === null &&
    session.stored === "in_progress" &&
    session.status === "abandoned";
  // The closing turn completes the session on the server; the turns say so
  // before the next render does.
  const over = status !== "in_progress" || step.actor === "none";
  const streaming = reply.kind === "streaming";
  const busy = sending || streaming;
  const turnCount = turns.length;

  // After a reply, the answer box is where the user goes next.
  useEffect(() => {
    if (answerNext.current) {
      answerNext.current = false;
      form.setFocus("text");
    }
  }, [turnCount, form]);

  // Opened from the history of a session that has its summary, with the page
  // not showing it. In an effect: the state set here has to paint, which it
  // would not inside a transition. Once, on opening: asking again is the
  // button's job.
  const askedOnOpen = useRef(false);

  useEffect(() => {
    if (askedOnOpen.current) {
      return;
    }

    askedOnOpen.current = true;

    if (!session.summary && summaryReady) {
      void loadSummary();
    }
    // Opening only: a summary asked for by hand has its own button, and this
    // effect would otherwise outlast every render that changes loadSummary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadSummary() {
    setSummary({ status: "loading" });
    summaryPanel.current?.focus();

    try {
      const result = await requestSimulationSummary(session.id);

      if (result.ok) {
        setSummary(result.data);
        return;
      }

      // A summary saved by another tab is the answer, not a reason to
      // generate a second one.
      const stored = await findStoredSummary(session.id);

      setSummary(
        stored
          ? { status: "ready", view: stored }
          : { status: "error", message: result.message },
      );
    } catch {
      setSummary({ status: "error", message: SUMMARY_FAILED_MESSAGE });
    }
  }

  // Not in a transition: the text has to paint as it arrives.
  async function requestReply() {
    setMicTestActive(false);
    setReply({ kind: "streaming", text: "" });

    try {
      const start = await streamInterviewerReply(session.id);

      if (start.status === "not_configured") {
        setReply({ kind: "not_configured" });
        return;
      }

      if (start.status === "error") {
        setReply({ kind: "error", message: start.message });
        return;
      }

      if (start.status !== "streaming") {
        // The server is somewhere else than this page thinks: read it again.
        setReply({ kind: "idle" });
        router.refresh();
        return;
      }

      const reader = start.events.getReader();

      for (;;) {
        const { done, value: event } = await reader.read();

        if (done) {
          break;
        }

        if (event.type === "delta") {
          setReply((current) =>
            current.kind === "streaming"
              ? { kind: "streaming", text: current.text + event.text }
              : current,
          );
        } else if (event.type === "done") {
          answerNext.current = !event.closed;
          setLearned((current) => [
            ...current,
            { ...event.turn, role: "interviewer" },
          ]);
          setSpoken(event.turn.content);
          setReply({ kind: "idle" });

          // Read from storage, not from the render that started the reply:
          // the switch may have been flipped while it streamed.
          if (readLocalFlag(INTERVIEWER_VOICE_KEY)) {
            void speakTurn(event.turn);
          }

          if (event.closed) {
            setEndedAs("completed");
            await loadSummary();
          }

          return;
        } else if (event.type === "superseded") {
          setReply({ kind: "idle" });
          router.refresh();
          return;
        } else {
          setReply({ kind: "error", message: event.message });
          return;
        }
      }

      // The stream ended without saying how.
      setReply({ kind: "error", message: REPLY_FAILED_MESSAGE });
    } catch {
      setReply({ kind: "error", message: REPLY_FAILED_MESSAGE });
    }
  }

  const send = useCallback(
    async (
      turn:
        | { kind: "answer"; text: string; scratchpad?: string }
        | { kind: ControlKind },
    ) => {
      setSending(true);

      try {
        const saved = await sendSimulationTurn({
          sessionId: session.id,
          ...turn,
        });

        if (!saved.ok) {
          const message = saved.fieldErrors?.text?.[0];

          if (message) {
            form.setError("text", { message });
          } else {
            router.refresh();
          }

          toast.error(saved.message);
          return;
        }

        setLearned((current) => [
          ...current,
          { ...saved.data.turn, role: "candidate" },
        ]);

        if (turn.kind === "answer") {
          form.reset({ text: "", scratchpad: "" });
          setScratchpad("");
          setLastSpokenSeconds(spokenSeconds);
          setSpokenSeconds(0);
        }
      } catch {
        toast.error("Jawaban gagal dikirim. Coba lagi.");
        return;
      } finally {
        setSending(false);
      }

      await requestReply();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [form, router, session.id, spokenSeconds],
  );

  const canAutoSend =
    handsFree &&
    !listening &&
    !busy &&
    !over &&
    step.actor === "candidate" &&
    answerText.trim() !== "";
  const autoSendSeconds = canAutoSend ? countdown : null;

  // Hands-free mode: when the candidate stops speaking and has text ready,
  // count down 3 seconds before auto-sending unless cancelled.
  useEffect(() => {
    if (!canAutoSend) {
      return;
    }

    let remaining = 3;
    const init = setTimeout(() => setCountdown(3), 0);
    const interval = setInterval(() => {
      remaining -= 1;

      if (remaining <= 0) {
        clearInterval(interval);
        void send({
          kind: "answer",
          text: form.getValues("text"),
          scratchpad,
        });
      } else {
        setCountdown(remaining);
      }
    }, 1000);

    return () => {
      clearTimeout(init);
      clearInterval(interval);
    };
  }, [canAutoSend, form, scratchpad, send]);

  async function handleStartRealtime() {
    setMicTestActive(false);
    stopInterviewerVoice();

    try {
      const result = await startRealtimeVoiceAction(session.id);

      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      if (result.data.status === "not_configured") {
        toast.error(
          "Mode suara langsung membutuhkan key Google Gemini atau OpenAI aktif di Pengaturan.",
        );
        return;
      }

      activeRealtimeMetaRef.current = {
        provider: result.data.bootstrap.provider,
        modelId: result.data.bootstrap.modelId,
      };
      await realtime.connect(result.data.bootstrap);
    } catch {
      toast.error("Gagal memulai mode suara langsung. Coba lagi.");
    }
  }

  async function handleStopRealtime() {
    realtime.disconnect();
    await syncQueueRef.current;
    router.refresh();
  }

  async function end() {
    setSending(true);

    try {
      if (realtime.status === "connected" || realtime.status === "connecting") {
        realtime.disconnect();
      }
      await syncQueueRef.current;

      const ended = await endSimulationSession(session.id);

      if (!ended.ok) {
        toast.error(ended.message);
        return;
      }

      setConfirmEnd(false);
      setEndedAs(ended.data.status);

      if (ended.data.status === "completed") {
        await loadSummary();
      }
    } catch {
      toast.error("Sesi gagal diakhiri. Coba lagi.");
    } finally {
      setSending(false);
    }
  }

  const conversation = (
    <Panel
      title="Percakapan"
      hint={
        turnCount > 0 ? (
          <>
            <span className="font-figure">{answers}</span> dari{" "}
            <span className="font-figure">{session.maxTurns}</span> jawaban
          </>
        ) : undefined
      }
    >
      {turnCount > 0 || streaming ? (
        <Transcript
          turns={turns}
          streaming={streaming ? reply.text : undefined}
        />
      ) : (
        <p className="text-sm text-muted-foreground">
          Belum ada yang diucapkan di sesi ini.
        </p>
      )}
      <p className="sr-only" role="status">
        {streaming ? "Interviewer sedang menjawab." : spoken}
      </p>
    </Panel>
  );

  if (over) {
    return (
      <div className="flex flex-col gap-4">
        <div ref={summaryPanel} tabIndex={-1} className="outline-none">
          <Panel title="Ringkasan">
            <div aria-live="polite" aria-busy={summary.status === "loading"}>
              <SummaryArea
                sessionId={session.id}
                status={status}
                summary={summary}
                initialShowReadinessSignal={session.showReadinessSignal}
                onRequest={loadSummary}
                onChange={(view) => setSummary({ status: "ready", view })}
              />
            </div>
          </Panel>
        </div>
        {conversation}
      </div>
    );
  }

  const realtimeLive =
    realtime.status === "connected" || realtime.status === "connecting";
  const isAiSpeaking =
    realtime.aiSpeaking || neuralAudio.speaking || synthesis.speaking;
  const activeSpeechLevel = realtimeLive
    ? realtime.aiAudioLevel
    : neuralAudio.speaking
      ? neuralAudio.level
      : synthesis.level;
  const activeViseme = realtimeLive
    ? realtime.aiViseme
    : neuralAudio.speaking
      ? neuralAudio.viseme
      : synthesis.viseme;
  const activeCandidateLevel = realtimeLive
    ? realtime.audioLevel
    : listening || micTestActive
      ? audioLevel
      : 0;
  const persona = pickInterviewerPersona(session.interviewType);
  const activity = deriveInterviewerActivity({
    isStreaming: streaming,
    isInterviewerSpeaking: isAiSpeaking,
    isCandidateSpeaking: realtimeLive
      ? realtime.userSpeaking || realtime.audioLevel > 0.12
      : listening || micTestActive,
  });

  const answerPanel = (
    <Panel
      title={
        stale
          ? "Sesi ditutup"
          : realtimeLive
            ? "Suara langsung"
            : step.actor === "candidate"
              ? "Giliranmu"
              : "Interviewer"
      }
    >
      {stale ? (
        <div className="flex flex-col items-start gap-3 text-sm">
          <p>
            Sesi ini sudah lebih dari {ABANDON_AFTER_HOURS} jam tidak
            dilanjutkan, jadi ditutup di sini.{" "}
            {answers > 0
              ? "Yang sudah kamu jawab tetap bisa diringkas."
              : "Belum ada jawaban di dalamnya."}
          </p>
          {answers > 0 ? (
            <Button type="button" disabled={busy} onClick={end}>
              {sending ? "Mengakhiri…" : "Akhiri dan lihat ringkasan"}
            </Button>
          ) : (
            <Link
              href="/practice/simulation/new"
              className={buttonVariants({ variant: "outline" })}
            >
              Mulai simulasi baru
            </Link>
          )}
        </div>
      ) : reply.kind === "not_configured" ? (
        <AiInvite simulation />
      ) : reply.kind === "error" ? (
        <div className="flex flex-col items-start gap-3 text-sm">
          <p role="alert">
            {reply.message} Percakapanmu sudah tersimpan, jadi tidak ada yang
            perlu diulang.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={requestReply}>
              Coba lagi
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirmEnd(true)}
            >
              Akhiri sesi
            </Button>
          </div>
        </div>
      ) : streaming ? (
        <p className="text-sm text-muted-foreground">
          Interviewer sedang menjawab…
        </p>
      ) : realtimeLive ? (
        <div className="flex flex-col items-start gap-3 text-sm">
          <p className="text-muted-foreground">
            {realtime.status === "connecting"
              ? "Menyiapkan koneksi suara langsung…"
              : "Bicara langsung seperti interview sungguhan. Jawabanmu otomatis tersimpan ke transkrip."}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setConfirmEnd(true)}
            >
              Akhiri sesi
            </Button>
          </div>
        </div>
      ) : step.actor === "interviewer" ? (
        <div className="flex flex-col items-start gap-3 text-sm">
          <p className="text-muted-foreground">
            {turnCount === 0
              ? "Tidak ada yang menilai di sini. Ambil napas dulu, lalu mulai saat kamu siap."
              : "Interviewer belum sempat menjawab giliranmu yang terakhir."}
          </p>
          <Button type="button" onClick={requestReply}>
            {turnCount === 0 ? "Mulai interview" : "Lanjutkan"}
          </Button>
        </div>
      ) : step.actor === "candidate" ? (
        <form
          onSubmit={form.handleSubmit(({ text }) =>
            send({ kind: "answer", text, scratchpad }),
          )}
          noValidate
        >
          <FieldGroup>
            <Field data-invalid={!!errors.text}>
              <FieldLabel htmlFor={`${id}-text`} className="sr-only">
                Jawabanmu
              </FieldLabel>
              <Textarea
                id={`${id}-text`}
                aria-describedby={describedBy(
                  `${id}-text-description`,
                  !!errors.text && `${id}-text-error`,
                )}
                aria-required
                rows={6}
                className="min-h-36"
                placeholder="Jawab seperti kamu mengucapkannya."
                aria-invalid={!!errors.text}
                disabled={busy}
                // What is heard rewrites the field as it is worked out.
                readOnly={listening}
                {...form.register("text")}
              />
              <FieldDescription
                id={`${id}-text-description`}
                className="flex justify-between gap-4"
              >
                <span>Jeda itu wajar. Tidak ada batas waktu.</span>
                <span className="font-figure">
                  {length}/{ANSWER_MAX_LENGTH}
                </span>
              </FieldDescription>
              <FieldError id={`${id}-text-error`} errors={[errors.text]} />
            </Field>

            {autoSendSeconds !== null ? (
              <div className="flex items-center justify-between gap-3 rounded-md border bg-muted/50 px-3 py-2 text-xs">
                <span>
                  Mengirim otomatis dalam{" "}
                  <span className="font-figure font-semibold">
                    {autoSendSeconds}
                  </span>{" "}
                  detik…
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setHandsFree(false);
                  }}
                >
                  Tunggu / Edit dulu
                </Button>
              </div>
            ) : null}

            <VoiceInput
              transcriptionProvider={transcriptionProvider}
              language={session.language}
              disabled={busy}
              read={() => form.getValues("text")}
              write={(text) =>
                form.setValue("text", text, {
                  shouldDirty: true,
                  shouldValidate: form.formState.isSubmitted,
                })
              }
              onListening={setListening}
              onSpoken={(seconds) =>
                setSpokenSeconds((total) => total + seconds)
              }
              // The interviewer's voice would be heard as part of the answer.
              onStart={stopInterviewerVoice}
            />

            <div className="flex flex-wrap items-center gap-2 border-t pt-5">
              {step.controlsLeft > 0
                ? CONTROL_KINDS.map((kind) => (
                    <Button
                      key={kind}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy || listening}
                      onClick={() => send({ kind })}
                    >
                      {CONTROL_PHRASES[session.language][kind]}
                    </Button>
                  ))
                : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => setConfirmEnd(true)}
              >
                Akhiri sesi
              </Button>
              <Button
                type="submit"
                disabled={busy || listening}
                className="ml-auto"
              >
                {sending ? "Mengirim…" : "Kirim jawaban"}
              </Button>
            </div>
          </FieldGroup>
        </form>
      ) : null}
      {lastSpokenSeconds > 0 && !stale ? (
        <SpokenDuration seconds={lastSpokenSeconds} earlier />
      ) : null}
    </Panel>
  );

  return (
    <div className="flex flex-col gap-4">
      <InterviewRoom
        segmentInfo={
          activeSegment
            ? {
                index: activeSegment.index,
                total: activeSegment.total,
                title: activeSegment.segment.title,
              }
            : null
        }
        timedMode={session.timedMode}
        startedAt={session.startedAt}
        interviewerQuestion={
          realtimeLive && realtime.liveInterviewerText.trim()
            ? realtime.liveInterviewerText
            : streaming
              ? reply.text || "…"
              : (latestInterviewerTurn?.content ?? null)
        }
        isInterviewerSpeaking={isAiSpeaking}
        isStreaming={streaming}
        voiceAvailable={Boolean(speechProvider) || synthesis.available}
        readAloud={readAloud}
        onToggleReadAloud={() => {
          if (readAloud) {
            stopInterviewerVoice();
          }

          setReadAloud(!readAloud);
        }}
        handsFree={handsFree}
        onToggleHandsFree={() => setHandsFree((current) => !current)}
        cameraActive={camera.active}
        cameraStarting={camera.starting}
        cameraError={camera.error}
        cameraStream={camera.stream}
        onToggleCamera={camera.toggle}
        audioLevel={activeCandidateLevel}
        listening={listening}
        conversationPanel={conversation}
        answerPanel={answerPanel}
        scratchpad={scratchpad}
        onScratchpadChange={setScratchpad}
        scratchpadDisabled={
          busy || (!realtimeLive && step.actor !== "candidate")
        }
        realtimeProvider={realtimeProvider}
        realtimeStatus={realtime.status}
        realtimeError={realtime.error}
        realtimeMuted={realtime.muted}
        realtimeAiSpeaking={realtime.aiSpeaking}
        realtimeUserSpeaking={realtime.userSpeaking}
        realtimeCandidateCaption={realtime.liveCandidateText}
        onStartRealtime={handleStartRealtime}
        onStopRealtime={handleStopRealtime}
        onToggleRealtimeMute={realtime.toggleMute}
        onInterruptRealtime={realtime.interrupt}
        onSendScratchpadToRealtime={() => {
          if (scratchpad.trim()) {
            realtime.sendScratchpad(scratchpad);
            toast.success("Scratchpad dikirim ke interviewer.");
          }
        }}
        persona={persona}
        activity={activity}
        visualMode={orbMode ? "orb" : "character"}
        onToggleVisualMode={() => setOrbMode(!orbMode)}
        viseme={activeViseme}
        speechLevel={activeSpeechLevel}
        candidateLevel={activeCandidateLevel}
        hideCaptions={hideCaptions}
        onToggleHideCaptions={() => setHideCaptions(!hideCaptions)}
        preStart={turnCount === 0 && !realtimeLive}
        micTestActive={micTestActive}
        onToggleMicTest={() => setMicTestActive((current) => !current)}
        reducedMotion={reducedMotion}
      />

      <AlertDialog open={confirmEnd} onOpenChange={setConfirmEnd}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Akhiri sesi ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {answers > 0
                ? "Sesi tidak bisa dilanjutkan lagi. Ringkasan disusun dari yang sudah kamu jawab."
                : "Belum ada jawaban, jadi sesi ini berakhir tanpa ringkasan. Kamu bisa mulai lagi kapan saja."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={sending}>Batal</AlertDialogCancel>
            <Button disabled={sending} onClick={end}>
              {sending ? "Mengakhiri…" : "Akhiri sesi"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function SummaryArea({
  sessionId,
  status,
  summary,
  initialShowReadinessSignal,
  onRequest,
  onChange,
}: {
  sessionId: string;
  status: PracticeSessionStatus;
  summary: SummaryState;
  initialShowReadinessSignal: boolean;
  onRequest: () => void;
  onChange: (view: Summary) => void;
}) {
  const again = (
    <Link
      href="/practice/simulation/new"
      className={buttonVariants({ variant: "outline", size: "sm" })}
    >
      Mulai simulasi baru
    </Link>
  );

  if (summary.status === "ready") {
    return (
      <SummaryView
        sessionId={sessionId}
        view={summary.view}
        initialShowReadinessSignal={initialShowReadinessSignal}
        onChange={onChange}
      />
    );
  }

  if (summary.status === "loading") {
    return (
      <p className="text-sm text-muted-foreground">
        Menyusun ringkasan dari percakapanmu. Biasanya kurang dari satu menit.
      </p>
    );
  }

  if (summary.status === "not_configured") {
    return <AiInvite simulation />;
  }

  if (summary.status === "error") {
    return (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p role="alert">
          {summary.message} Percakapanmu sudah tersimpan, jadi ringkasannya bisa
          diminta lagi kapan saja.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onRequest}>
            Coba lagi
          </Button>
          {/* The provider may keep refusing until something changes at its
              end, and the notes of the session are not lost meanwhile. */}
          <Link
            href="/practice/simulation/new"
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Mulai simulasi baru
          </Link>
        </div>
      </div>
    );
  }

  // Ended before anything was answered: there is nothing to summarize.
  if (summary.status === "empty" || status === "abandoned") {
    return (
      <div className="flex flex-col items-start gap-3 text-sm">
        <p className="text-muted-foreground">
          Sesi ini berakhir sebelum ada jawaban, jadi tidak ada ringkasannya.
          Tidak apa-apa: mulai lagi saat kamu siap.
        </p>
        {again}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-3 text-sm">
      <p className="text-muted-foreground">
        Sesi ini sudah selesai, tapi ringkasannya belum disusun. Percakapanmu
        tetap ada di bawah, dan bisa diminta lagi kapan saja.
      </p>
      <Button type="button" variant="outline" size="sm" onClick={onRequest}>
        Minta ringkasan
      </Button>
    </div>
  );
}
