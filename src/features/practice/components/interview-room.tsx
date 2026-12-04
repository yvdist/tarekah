"use client";

import {
  Camera,
  CameraOff,
  Clock,
  Code2,
  MessageSquare,
  Mic,
  MicOff,
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { MegaMendung } from "@/components/brand/mega-mendung";
import { Panel } from "@/components/panel";
import { Button } from "@/components/ui/button";
import {
  REALTIME_PROVIDER_LABELS,
  type RealtimeProvider,
} from "@/features/ai/realtime";
import type { RealtimeConnectionStatus } from "@/hooks/use-realtime-interviewer";
import { cn } from "@/lib/utils";
import { SCRATCHPAD_MAX_LENGTH } from "../schemas";

const SCRATCHPAD_MODES = [
  { value: "notes", label: "Catatan" },
  { value: "code", label: "Kode" },
  { value: "sql", label: "SQL" },
  { value: "architecture", label: "Arsitektur" },
] as const;

type ScratchpadMode = (typeof SCRATCHPAD_MODES)[number]["value"];

export function InterviewRoom({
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
}: {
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
}) {
  const id = useId();
  const [tab, setTab] = useState<"transcript" | "scratchpad">("transcript");
  const [scratchpadMode, setScratchpadMode] = useState<ScratchpadMode>("notes");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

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

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    video.srcObject = cameraStream;
  }, [cameraStream]);

  const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, "0");
  const seconds = String(elapsedSeconds % 60).padStart(2, "0");
  const realtimeLive =
    realtimeStatus === "connected" || realtimeStatus === "connecting";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 text-sm">
        <div className="flex flex-wrap items-center gap-3">
          {segmentInfo ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" aria-hidden />
              Segmen{" "}
              <span className="font-figure text-foreground">
                {segmentInfo.index + 1}/{segmentInfo.total}
              </span>
              <span aria-hidden>·</span>
              <span className="text-foreground">{segmentInfo.title}</span>
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">
              Ruang simulasi langsung
            </span>
          )}
          {timedMode ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-0.5 font-figure text-xs">
              <Clock className="size-3 text-muted-foreground" aria-hidden />
              {minutes}:{seconds}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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
              {realtimeStatus === "connecting"
                ? "Menghubungkan…"
                : realtimeLive
                  ? "Keluar suara langsung"
                  : "Suara langsung"}
            </Button>
          ) : null}

          {voiceAvailable && !realtimeLive ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={readAloud}
              onClick={onToggleReadAloud}
            >
              {readAloud ? <VolumeX /> : <Volume2 />}
              {readAloud ? "Matikan suara interviewer" : "Bacakan pertanyaan"}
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

          <Button
            type="button"
            variant={cameraActive ? "secondary" : "ghost"}
            size="sm"
            disabled={cameraStarting}
            aria-pressed={cameraActive}
            onClick={onToggleCamera}
          >
            {cameraActive ? <CameraOff /> : <Camera />}
            {cameraStarting
              ? "Membuka…"
              : cameraActive
                ? "Matikan kamera"
                : "Kamera"}
          </Button>
        </div>
      </div>

      {cameraError ? (
        <p role="status" className="text-xs text-muted-foreground">
          {cameraError}
        </p>
      ) : null}

      {realtimeError ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card px-4 py-2.5 text-xs text-muted-foreground"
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

      <div className="grid items-start gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="relative overflow-hidden rounded-lg border bg-card p-5">
            <MegaMendung className="pointer-events-none absolute -top-8 -right-10 w-44 text-foreground/[0.06]" />
            <div className="relative flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={cn(
                      "inline-block size-2 rounded-full",
                      isStreaming ||
                        isInterviewerSpeaking ||
                        realtimeAiSpeaking ||
                        realtimeUserSpeaking
                        ? "animate-pulse bg-primary"
                        : "bg-muted-foreground/40",
                    )}
                    aria-hidden
                  />
                  <span>
                    {realtimeLive && realtimeProvider
                      ? `${REALTIME_PROVIDER_LABELS[realtimeProvider]} · ${
                          realtimeStatus === "connecting"
                            ? "Menghubungkan…"
                            : realtimeAiSpeaking
                              ? "Interviewer berbicara…"
                              : realtimeMuted
                                ? "Mikrofon dibisukan"
                                : realtimeUserSpeaking
                                  ? "Mendengarkan jawabanmu…"
                                  : "Mendengarkan"
                        }`
                      : isStreaming
                        ? "Interviewer sedang berbicara…"
                        : isInterviewerSpeaking
                          ? "Membacakan pertanyaan…"
                          : "Interviewer"}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-pretty">
                  {interviewerQuestion ??
                    "Tekan Mulai interview saat kamu sudah siap. Ambil napas sebentar."}
                </p>
                {realtimeLive && realtimeCandidateCaption.trim() ? (
                  <p className="rounded-md bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
                    Kamu: {realtimeCandidateCaption}
                  </p>
                ) : null}
              </div>

              {cameraActive ? (
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    aria-label="Pratinjau kamera lokal"
                    className="h-24 w-32 -scale-x-100 rounded-md border bg-muted object-cover"
                  />
                  <span className="max-w-32 text-right text-[11px] leading-tight text-muted-foreground">
                    Hanya tampil di layarmu
                  </span>
                </div>
              ) : null}
            </div>

            {listening || (realtimeStatus === "connected" && !realtimeMuted) ? (
              <div
                aria-hidden
                className="mt-3 flex h-3 items-end gap-1 border-t pt-2"
              >
                {[0.3, 0.55, 0.85, 1, 0.75, 0.45, 0.25].map((weight, idx) => (
                  <span
                    key={idx}
                    className="w-1 rounded-full bg-primary transition-all duration-75"
                    style={{
                      height: `${Math.max(20, Math.round(audioLevel * weight * 100))}%`,
                    }}
                  />
                ))}
              </div>
            ) : null}

            {realtimeStatus === "connected" &&
            onToggleRealtimeMute &&
            onInterruptRealtime &&
            onStopRealtime ? (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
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
                  Beralih ke mode giliran
                </Button>
              </div>
            ) : null}
          </div>

          {answerPanel}
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div
            role="tablist"
            aria-label="Panel konteks ruang interview"
            className="grid grid-cols-2 gap-1 rounded-lg border bg-muted/50 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "transcript"}
              onClick={() => setTab("transcript")}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                tab === "transcript"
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
              aria-selected={tab === "scratchpad"}
              onClick={() => setTab("scratchpad")}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                tab === "scratchpad"
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Code2 className="size-3.5" aria-hidden />
              Scratchpad / Kode
              {scratchpad.trim() ? (
                <span
                  className="size-1.5 rounded-full bg-primary"
                  aria-hidden
                />
              ) : null}
            </button>
          </div>

          <div hidden={tab !== "transcript"}>{conversationPanel}</div>

          <div hidden={tab !== "scratchpad"}>
            <Panel
              title="Scratchpad / Kode"
              action={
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
              }
            >
              <div className="flex flex-col gap-2">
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
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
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
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
