"use client";

import {
  ArrowLeft,
  Camera,
  CameraOff,
  Captions,
  CaptionsOff,
  Clock,
  Code2,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Radio,
  Sparkles,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Logomark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import type { RealtimeProvider } from "@/features/ai/realtime";
import type { RealtimeConnectionStatus } from "@/hooks/use-realtime-interviewer";
import { cn } from "@/lib/utils";
import {
  INTERVIEWER_PERSONAS,
  type InterviewerActivityState,
  type InterviewerPersona,
  type InterviewerVisualMode,
  type SpeechViseme,
} from "../avatar";
import { SCRATCHPAD_MAX_LENGTH } from "../schemas";
import { InterviewerStage } from "./interviewer-stage";

const SCRATCHPAD_MODES = [
  { value: "notes", label: "Catatan" },
  { value: "code", label: "Kode" },
  { value: "sql", label: "SQL" },
  { value: "architecture", label: "Arsitektur" },
] as const;

type ScratchpadMode = (typeof SCRATCHPAD_MODES)[number]["value"];
type DrawerTab = "closed" | "transcript" | "scratchpad";

export function InterviewRoom({
  settingsSummary,
  application,
  answers = 0,
  maxTurns = 6,
  segmentInfo,
  timedMode,
  startedAt,
  interviewerQuestion,
  isInterviewerSpeaking,
  isStreaming,
  voiceAvailable,
  readAloud,
  onToggleReadAloud,
  handsFree,
  onToggleHandsFree,
  cameraActive,
  cameraStarting,
  cameraError,
  cameraStream,
  onToggleCamera,
  audioLevel,
  listening,
  conversationPanel,
  answerPanel,
  scratchpad,
  onScratchpadChange,
  scratchpadDisabled,
  onRequestEnd,
  endDisabled = false,
  realtimeProvider = null,
  realtimeStatus = "idle",
  realtimeError = null,
  realtimeMuted = false,
  realtimeAiSpeaking = false,
  realtimeUserSpeaking = false,
  realtimeCandidateCaption = "",
  onStartRealtime,
  onStopRealtime,
  onToggleRealtimeMute,
  onInterruptRealtime,
  onSendScratchpadToRealtime,
  persona = INTERVIEWER_PERSONAS.rani,
  activity = "idle",
  visualMode = "character",
  onToggleVisualMode,
  viseme = "closed",
  speechLevel = 0,
  candidateLevel = audioLevel,
  hideCaptions = false,
  onToggleHideCaptions,
  preStart = false,
  micTestActive = false,
  onToggleMicTest,
  reducedMotion = false,
}: {
  settingsSummary?: string;
  application?: { id: string; position: string; companyName: string } | null;
  answers?: number;
  maxTurns?: number;
  segmentInfo: { index: number; total: number; title: string } | null;
  timedMode: boolean;
  startedAt: Date;
  interviewerQuestion: string | null;
  isInterviewerSpeaking: boolean;
  isStreaming: boolean;
  voiceAvailable: boolean;
  readAloud: boolean;
  onToggleReadAloud: () => void;
  handsFree: boolean;
  onToggleHandsFree: () => void;
  cameraActive: boolean;
  cameraStarting: boolean;
  cameraError: string | null;
  cameraStream: MediaStream | null;
  onToggleCamera: () => void;
  audioLevel: number;
  listening: boolean;
  conversationPanel: React.ReactNode;
  answerPanel: React.ReactNode;
  scratchpad: string;
  onScratchpadChange: (value: string) => void;
  scratchpadDisabled: boolean;
  onRequestEnd?: () => void;
  endDisabled?: boolean;
  realtimeProvider?: RealtimeProvider | null;
  realtimeStatus?: RealtimeConnectionStatus;
  realtimeError?: string | null;
  realtimeMuted?: boolean;
  realtimeAiSpeaking?: boolean;
  realtimeUserSpeaking?: boolean;
  realtimeCandidateCaption?: string;
  onStartRealtime?: () => void;
  onStopRealtime?: () => void;
  onToggleRealtimeMute?: () => void;
  onInterruptRealtime?: () => void;
  onSendScratchpadToRealtime?: () => void;
  persona?: InterviewerPersona;
  activity?: InterviewerActivityState;
  visualMode?: InterviewerVisualMode;
  onToggleVisualMode?: () => void;
  viseme?: SpeechViseme;
  speechLevel?: number;
  candidateLevel?: number;
  hideCaptions?: boolean;
  onToggleHideCaptions?: () => void;
  preStart?: boolean;
  micTestActive?: boolean;
  onToggleMicTest?: () => void;
  reducedMotion?: boolean;
}) {
  const id = useId();
  const [drawer, setDrawer] = useState<DrawerTab>("closed");
  const [scratchpadMode, setScratchpadMode] = useState<ScratchpadMode>("notes");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!timedMode) {
      return;
    }

    const update = () => {
      const diff = Math.max(
        0,
        Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000),
      );
      setElapsedSeconds(diff);
    };

    update();
    const timer = setInterval(update, 1000);

    return () => clearInterval(timer);
  }, [timedMode, startedAt]);

  const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const seconds = String(elapsedSeconds % 60).padStart(2, "0");
  const realtimeLive =
    realtimeStatus === "connected" || realtimeStatus === "connecting";

  const toggleDrawer = (target: Exclude<DrawerTab, "closed">) => {
    setDrawer((current) => (current === target ? "closed" : target));
  };

  return (
    <div
      data-studio-mode
      className="flex h-dvh w-full flex-col overflow-hidden bg-background"
    >
      {/* Zone 1: Slim Top Studio Bar */}
      <header className="flex h-13 shrink-0 items-center justify-between gap-3 border-b bg-card/90 px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/practice"
            className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Semua latihan</span>
          </Link>
          <span
            aria-hidden
            className="hidden h-4 w-px bg-border sm:inline-block"
          />
          <Logomark className="hidden size-5 sm:block" />
          <div className="flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
            <span className="truncate font-medium text-foreground">
              {settingsSummary || "Simulasi interview"}
            </span>
            {application ? (
              <>
                <span aria-hidden className="hidden md:inline">
                  ·
                </span>
                <Link
                  href={`/applications/${application.id}`}
                  className="hidden truncate underline underline-offset-4 hover:text-foreground md:inline"
                >
                  {application.position} di {application.companyName}
                </Link>
              </>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {segmentInfo ? (
            <span className="hidden items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-0.5 text-xs text-muted-foreground lg:inline-flex">
              <Sparkles className="size-3 text-primary" aria-hidden />
              <span className="font-figure text-foreground">
                {segmentInfo.index + 1}/{segmentInfo.total}
              </span>
              <span className="max-w-44 truncate">{segmentInfo.title}</span>
            </span>
          ) : null}

          {timedMode ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 font-figure text-xs">
              <Clock className="size-3 text-muted-foreground" aria-hidden />
              {minutes}:{seconds}
            </span>
          ) : null}

          {realtimeProvider && onStartRealtime && onStopRealtime ? (
            <Button
              type="button"
              variant={realtimeLive ? "secondary" : "outline"}
              size="sm"
              disabled={realtimeStatus === "connecting"}
              aria-pressed={realtimeLive}
              onClick={realtimeLive ? onStopRealtime : onStartRealtime}
            >
              <Radio className="size-3.5" aria-hidden />
              <span className="hidden sm:inline">
                {realtimeStatus === "connecting"
                  ? "Menghubungkan…"
                  : realtimeLive
                    ? "Keluar suara langsung"
                    : "Suara langsung"}
              </span>
            </Button>
          ) : null}
        </div>
      </header>

      {/* Zone 2: Center Video Stage + Slim Docked Composer + Collapsible Right Drawer */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2.5 p-3 sm:p-4">
          {cameraError ? (
            <p role="status" className="shrink-0 text-xs text-muted-foreground">
              {cameraError}
            </p>
          ) : null}

          {realtimeError ? (
            <div
              role="status"
              className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-3 py-1.5 text-xs text-muted-foreground"
            >
              <span>{realtimeError}</span>
              {onStartRealtime ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onStartRealtime}
                >
                  Coba sambungkan lagi
                </Button>
              ) : null}
            </div>
          ) : null}

          <InterviewerStage
            persona={persona}
            activity={activity}
            visualMode={visualMode}
            onToggleVisualMode={onToggleVisualMode}
            viseme={viseme}
            speechLevel={speechLevel}
            candidateLevel={candidateLevel}
            reducedMotion={reducedMotion}
            interviewerQuestion={interviewerQuestion}
            isStreaming={isStreaming}
            isInterviewerSpeaking={isInterviewerSpeaking}
            hideCaptions={hideCaptions}
            cameraActive={cameraActive}
            cameraStream={cameraStream}
            listening={listening}
            preStart={preStart}
            micTestActive={micTestActive}
            onToggleMicTest={onToggleMicTest}
            drawerOpen={drawer !== "closed"}
            realtimeProvider={realtimeProvider}
            realtimeStatus={realtimeStatus}
            realtimeMuted={realtimeMuted}
            realtimeAiSpeaking={realtimeAiSpeaking}
            realtimeUserSpeaking={realtimeUserSpeaking}
            realtimeCandidateCaption={realtimeCandidateCaption}
          />

          <div className="shrink-0">{answerPanel}</div>
        </div>

        {/* Collapsible Right Drawer (Desktop inline, Mobile slide-over) */}
        {drawer !== "closed" ? (
          <aside
            aria-label="Panel percakapan dan scratchpad"
            className="absolute inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l bg-card shadow-lg lg:static lg:w-96 lg:max-w-none lg:shadow-none"
          >
            <div className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2">
              <div
                role="tablist"
                aria-label="Panel konteks ruang interview"
                className="grid flex-1 grid-cols-2 gap-1 rounded-lg bg-muted/50 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawer === "transcript"}
                  onClick={() => setDrawer("transcript")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    drawer === "transcript"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <MessageSquare className="size-3.5" aria-hidden />
                  Percakapan
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={drawer === "scratchpad"}
                  onClick={() => setDrawer("scratchpad")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    drawer === "scratchpad"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Code2 className="size-3.5" aria-hidden />
                  Scratchpad
                  {scratchpad.trim() ? (
                    <span
                      className="size-1.5 rounded-full bg-primary"
                      aria-hidden
                    />
                  ) : null}
                </button>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Tutup panel"
                onClick={() => setDrawer("closed")}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <div hidden={drawer !== "transcript"}>{conversationPanel}</div>

              <div
                hidden={drawer !== "scratchpad"}
                className="flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Scratchpad / Kode
                  </span>
                  <div className="flex items-center gap-1">
                    {SCRATCHPAD_MODES.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setScratchpadMode(item.value)}
                        className={cn(
                          "rounded px-2 py-0.5 text-xs transition-colors",
                          scratchpadMode === item.value
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <label htmlFor={`${id}-scratchpad`} className="sr-only">
                  Catatan atau kode scratchpad
                </label>
                <textarea
                  id={`${id}-scratchpad`}
                  value={scratchpad}
                  disabled={scratchpadDisabled}
                  maxLength={SCRATCHPAD_MAX_LENGTH}
                  onChange={(event) => onScratchpadChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Tab") {
                      event.preventDefault();
                      const el = event.currentTarget;
                      const start = el.selectionStart;
                      const end = el.selectionEnd;
                      const next =
                        scratchpad.slice(0, start) +
                        "  " +
                        scratchpad.slice(end);
                      onScratchpadChange(next.slice(0, SCRATCHPAD_MAX_LENGTH));
                      requestAnimationFrame(() => {
                        el.selectionStart = el.selectionEnd = start + 2;
                      });
                    }
                  }}
                  rows={14}
                  placeholder={
                    scratchpadMode === "sql"
                      ? "Tulis query SQL atau skema tabel di sini…"
                      : scratchpadMode === "code"
                        ? "Tulis cuplikan kode atau pseudocode di sini…"
                        : scratchpadMode === "architecture"
                          ? "Tuliskan komponen, alur data, atau trade-off arsitektur di sini…"
                          : "Tulis poin jawaban, perhitungan, atau catatanmu di sini…"
                  }
                  className="min-h-64 w-full resize-y rounded-md border bg-background px-3 py-2 font-mono text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span>
                    {realtimeStatus === "connected"
                      ? "Kirim catatan/kode langsung ke interviewer suara."
                      : "Ikut terbaca interviewer saat kamu mengirim jawaban berikutnya."}
                  </span>
                  <div className="flex items-center gap-2">
                    {realtimeStatus === "connected" &&
                    onSendScratchpadToRealtime ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!scratchpad.trim()}
                        onClick={onSendScratchpadToRealtime}
                      >
                        Kirim ke interviewer
                      </Button>
                    ) : null}
                    <span className="shrink-0 font-figure">
                      {scratchpad.length}/{SCRATCHPAD_MAX_LENGTH}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        ) : null}
      </div>

      {/* Zone 3: Tarékah Bottom Call Control Dock */}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t bg-card px-4 py-2.5">
        <div className="hidden items-center gap-2 text-xs text-muted-foreground md:flex">
          <span className="font-figure font-medium text-foreground">
            {answers}/{maxTurns}
          </span>
          <span>jawaban</span>
          <span aria-hidden>·</span>
          <span>{persona.name}</span>
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5">
          {realtimeStatus === "connected" &&
          onToggleRealtimeMute &&
          onInterruptRealtime &&
          onStopRealtime ? (
            <>
              <Button
                type="button"
                variant={realtimeMuted ? "secondary" : "outline"}
                size="sm"
                aria-pressed={realtimeMuted}
                onClick={onToggleRealtimeMute}
              >
                {realtimeMuted ? <MicOff /> : <Mic />}
                {realtimeMuted ? "Nyalakan mikrofon" : "Bisukan"}
              </Button>
              {realtimeAiSpeaking ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onInterruptRealtime}
                >
                  Potong / Giliran saya
                </Button>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onStopRealtime}
              >
                Mode giliran
              </Button>
            </>
          ) : (
            <>
              {voiceAvailable && !realtimeLive ? (
                <Button
                  type="button"
                  variant={readAloud ? "secondary" : "outline"}
                  size="sm"
                  aria-pressed={readAloud}
                  onClick={onToggleReadAloud}
                >
                  {readAloud ? <VolumeX /> : <Volume2 />}
                  {readAloud
                    ? "Matikan suara interviewer"
                    : "Bacakan pertanyaan"}
                </Button>
              ) : null}

              {!realtimeLive ? (
                <Button
                  type="button"
                  variant={handsFree ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={handsFree}
                  onClick={onToggleHandsFree}
                >
                  {handsFree ? "Hands-free aktif" : "Mode hands-free"}
                </Button>
              ) : null}
            </>
          )}

          <Button
            type="button"
            variant={cameraActive ? "secondary" : "outline"}
            size="sm"
            disabled={cameraStarting}
            aria-pressed={cameraActive}
            onClick={onToggleCamera}
          >
            {cameraActive ? <CameraOff /> : <Camera />}
            <span className="hidden sm:inline">
              {cameraStarting
                ? "Membuka…"
                : cameraActive
                  ? "Matikan kamera"
                  : "Kamera"}
            </span>
          </Button>

          {onToggleHideCaptions ? (
            <Button
              type="button"
              variant={!hideCaptions ? "ghost" : "secondary"}
              size="sm"
              aria-pressed={!hideCaptions}
              onClick={onToggleHideCaptions}
            >
              {hideCaptions ? <CaptionsOff /> : <Captions />}
              {hideCaptions ? "Tampilkan teks" : "CC"}
            </Button>
          ) : null}

          {onToggleVisualMode ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={visualMode === "orb"}
              onClick={onToggleVisualMode}
            >
              {visualMode === "character" ? <Sparkles /> : <UserRound />}
              <span className="hidden sm:inline">
                {visualMode === "character" ? "Aura" : "Potret"}
              </span>
            </Button>
          ) : null}

          {onRequestEnd ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={endDisabled}
              onClick={onRequestEnd}
              className="rounded-full px-3.5"
            >
              <PhoneOff className="size-3.5" aria-hidden />
              Akhiri sesi
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={drawer === "transcript" ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={drawer === "transcript"}
            onClick={() => toggleDrawer("transcript")}
          >
            <MessageSquare className="size-3.5" aria-hidden />
            <span>Percakapan</span>
            {answers > 0 ? (
              <span className="rounded-full bg-muted px-1.5 py-0.5 font-figure text-[10px]">
                {answers}
              </span>
            ) : null}
          </Button>

          <Button
            type="button"
            variant={drawer === "scratchpad" ? "secondary" : "ghost"}
            size="sm"
            aria-pressed={drawer === "scratchpad"}
            onClick={() => toggleDrawer("scratchpad")}
          >
            <Code2 className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Scratchpad</span>
            {scratchpad.trim() ? (
              <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            ) : null}
          </Button>
        </div>
      </footer>
    </div>
  );
}
