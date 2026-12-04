"use client";

import { Mic, MicOff, Sparkles, UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  REALTIME_PROVIDER_LABELS,
  type RealtimeProvider,
} from "@/features/ai/realtime";
import type { RealtimeConnectionStatus } from "@/hooks/use-realtime-interviewer";
import { cn } from "@/lib/utils";
import type {
  InterviewerActivityState,
  InterviewerPersona,
  InterviewerVisualMode,
  SpeechViseme,
} from "../avatar";
import { EditorialAvatar } from "./editorial-avatar";
import { PresenceOrb } from "./presence-orb";

function AudioBars({ level }: { level: number }) {
  return (
    <div aria-hidden="true" className="flex h-3 items-end gap-0.5">
      {[0.3, 0.55, 0.85, 1, 0.75, 0.45, 0.25].map((weight, idx) => (
        <span
          key={idx}
          className="w-0.5 rounded-full bg-primary transition-all duration-75"
          style={{
            height: `${Math.max(20, Math.round(level * weight * 100))}%`,
          }}
        />
      ))}
    </div>
  );
}

export function InterviewerStage({
  persona,
  activity,
  visualMode,
  onToggleVisualMode,
  viseme,
  speechLevel,
  candidateLevel,
  reducedMotion,
  interviewerQuestion,
  isStreaming,
  isInterviewerSpeaking,
  hideCaptions,
  cameraActive,
  cameraStream,
  listening,
  preStart,
  micTestActive,
  onToggleMicTest,
  drawerOpen,
  realtimeProvider,
  realtimeStatus,
  realtimeMuted,
  realtimeAiSpeaking,
  realtimeUserSpeaking,
  realtimeCandidateCaption,
}: {
  persona: InterviewerPersona;
  activity: InterviewerActivityState;
  visualMode: InterviewerVisualMode;
  onToggleVisualMode?: () => void;
  viseme: SpeechViseme;
  speechLevel: number;
  candidateLevel: number;
  reducedMotion: boolean;
  interviewerQuestion: string | null;
  isStreaming: boolean;
  isInterviewerSpeaking: boolean;
  hideCaptions: boolean;
  cameraActive: boolean;
  cameraStream: MediaStream | null;
  listening: boolean;
  preStart: boolean;
  micTestActive: boolean;
  onToggleMicTest?: () => void;
  drawerOpen: boolean;
  realtimeProvider: RealtimeProvider | null;
  realtimeStatus: RealtimeConnectionStatus;
  realtimeMuted: boolean;
  realtimeAiSpeaking: boolean;
  realtimeUserSpeaking: boolean;
  realtimeCandidateCaption: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.srcObject = cameraStream;
  }, [cameraStream, cameraActive, drawerOpen]);

  const realtimeLive =
    realtimeStatus === "connected" || realtimeStatus === "connecting";

  const statusLabel =
    realtimeLive && realtimeProvider
      ? `${REALTIME_PROVIDER_LABELS[realtimeProvider]} · ${
          realtimeStatus === "connecting"
            ? "Menghubungkan…"
            : realtimeAiSpeaking
              ? "Berbicara…"
              : realtimeMuted
                ? "Mikrofon dibisukan"
                : realtimeUserSpeaking
                  ? "Mendengarkan…"
                  : "Mendengarkan"
        }`
      : isStreaming
        ? "Sedang berpikir & menjawab…"
        : isInterviewerSpeaking
          ? "Berbicara…"
          : listening
            ? "Mendengarkanmu…"
            : preStart
              ? "Siap mulai"
              : "Mendengarkan";

  const avatarProps = {
    persona,
    activity,
    viseme,
    speechLevel,
    candidateLevel,
    reducedMotion,
  };

  const splitGrid = cameraActive && !drawerOpen;
  const pipCamera = cameraActive && drawerOpen;
  const showMicBars =
    listening ||
    micTestActive ||
    (realtimeStatus === "connected" && !realtimeMuted);

  const captionText =
    interviewerQuestion ??
    "Tekan Mulai interview saat kamu sudah siap. Ambil napas sebentar.";

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      {/* Main 1-on-1 adaptive video grid */}
      <div
        className={cn(
          "relative min-h-0 flex-1",
          splitGrid
            ? "grid grid-cols-1 gap-3 md:grid-cols-[1.35fr_1fr]"
            : "block",
        )}
      >
        {/* Interviewer primary tile */}
        <div className="relative h-full min-h-[220px] w-full overflow-hidden rounded-xl border bg-card">
          {visualMode === "orb" ? (
            <PresenceOrb {...avatarProps} />
          ) : (
            <EditorialAvatar {...avatarProps} />
          )}

          {/* Top-left live status pill */}
          <div className="absolute top-3 left-3 z-20 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-xs text-white backdrop-blur-xs">
            <span
              className={cn(
                "inline-block size-2 rounded-full",
                isStreaming ||
                  isInterviewerSpeaking ||
                  realtimeAiSpeaking ||
                  realtimeUserSpeaking ||
                  listening
                  ? "animate-pulse bg-primary"
                  : "bg-white/60",
              )}
              aria-hidden
            />
            <span>{statusLabel}</span>
          </div>

          {/* Non-blocking inline Green Room readiness pill before first turn */}
          {preStart ? (
            <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center gap-1.5 rounded-lg border bg-card/90 p-1.5 shadow-xs backdrop-blur-xs">
              {onToggleMicTest ? (
                <Button
                  type="button"
                  variant={micTestActive ? "secondary" : "ghost"}
                  size="sm"
                  aria-pressed={micTestActive}
                  onClick={onToggleMicTest}
                >
                  {micTestActive ? <MicOff /> : <Mic />}
                  {micTestActive ? "Hentikan uji mic" : "Uji mikrofon"}
                </Button>
              ) : null}
              {onToggleVisualMode ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onToggleVisualMode}
                >
                  {visualMode === "character" ? <Sparkles /> : <UserRound />}
                  {visualMode === "character" ? "Aura" : "Potret"}
                </Button>
              ) : null}
            </div>
          ) : null}

          {/* Floating Live Caption (CC) pill */}
          {!hideCaptions ? (
            <div className="pointer-events-none absolute inset-x-4 bottom-14 z-10 flex justify-center sm:inset-x-10">
              <div className="max-w-2xl rounded-lg border bg-card/92 px-4 py-2 text-center shadow-sm backdrop-blur-xs">
                <p className="line-clamp-3 text-xs leading-relaxed text-pretty text-card-foreground sm:text-sm">
                  {captionText}
                </p>
                {realtimeLive && realtimeCandidateCaption.trim() ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Kamu: {realtimeCandidateCaption}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* Mic level indicator when camera is off */}
          {!cameraActive && showMicBars ? (
            <div className="absolute right-3 bottom-3 z-20 flex items-center gap-2 rounded-full border bg-card/90 px-3 py-1 text-[11px] text-muted-foreground backdrop-blur-xs">
              <Mic className="size-3 text-primary" aria-hidden />
              <AudioBars level={candidateLevel} />
            </div>
          ) : null}

          {/* Floating Corner PiP Candidate Tile when right drawer is open */}
          {pipCamera ? (
            <div className="absolute right-3 bottom-3 z-20 aspect-video w-36 overflow-hidden rounded-xl border bg-muted shadow-md sm:w-44">
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                aria-label="Pratinjau kamera lokal"
                className="size-full -scale-x-100 object-cover"
              />
              <div className="absolute bottom-1.5 left-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white backdrop-blur-xs">
                Kamu
              </div>
            </div>
          ) : null}
        </div>

        {/* Side-by-side Candidate Self-View Tile when camera is ON & drawer closed */}
        {splitGrid ? (
          <div className="relative h-full min-h-[180px] w-full overflow-hidden rounded-xl border bg-muted">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label="Pratinjau kamera lokal"
              className="size-full -scale-x-100 object-cover"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"
            />
            <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2 rounded-lg bg-black/60 px-3 py-1.5 text-white backdrop-blur-xs">
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-medium">Kamu</span>
                <span className="text-[11px] text-white/75">
                  Hanya tampil di layarmu
                </span>
              </div>
              {showMicBars ? (
                <div className="pl-1">
                  <AudioBars level={candidateLevel} />
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
