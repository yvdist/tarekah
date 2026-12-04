"use client";

import {
  Camera,
  CameraOff,
  Captions,
  CaptionsOff,
  Mic,
  MicOff,
  Sparkles,
  UserRound,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { MegaMendung } from "@/components/brand/mega-mendung";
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
          className="w-1 rounded-full bg-primary transition-all duration-75"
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
  voiceAvailable,
  readAloud,
  onToggleReadAloud,
  handsFree,
  onToggleHandsFree,
  hideCaptions,
  onToggleHideCaptions,
  cameraActive,
  cameraStarting,
  cameraStream,
  onToggleCamera,
  listening,
  preStart,
  micTestActive,
  onToggleMicTest,
  realtimeProvider,
  realtimeStatus,
  realtimeMuted,
  realtimeAiSpeaking,
  realtimeUserSpeaking,
  realtimeCandidateCaption,
  onStopRealtime,
  onToggleRealtimeMute,
  onInterruptRealtime,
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
  voiceAvailable: boolean;
  readAloud: boolean;
  onToggleReadAloud: () => void;
  handsFree: boolean;
  onToggleHandsFree: () => void;
  hideCaptions: boolean;
  onToggleHideCaptions?: () => void;
  cameraActive: boolean;
  cameraStarting: boolean;
  cameraStream: MediaStream | null;
  onToggleCamera: () => void;
  listening: boolean;
  preStart: boolean;
  micTestActive: boolean;
  onToggleMicTest?: () => void;
  realtimeProvider: RealtimeProvider | null;
  realtimeStatus: RealtimeConnectionStatus;
  realtimeMuted: boolean;
  realtimeAiSpeaking: boolean;
  realtimeUserSpeaking: boolean;
  realtimeCandidateCaption: string;
  onStopRealtime?: () => void;
  onToggleRealtimeMute?: () => void;
  onInterruptRealtime?: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.srcObject = cameraStream;
  }, [cameraStream]);

  const realtimeLive =
    realtimeStatus === "connected" || realtimeStatus === "connecting";

  const statusLabel =
    realtimeLive && realtimeProvider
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
          : listening
            ? "Mendengarkan jawabanmu…"
            : preStart
              ? "Siap mulai"
              : "Interviewer";

  const avatarProps = {
    persona,
    activity,
    viseme,
    speechLevel,
    candidateLevel,
    reducedMotion,
  };

  return (
    <div className="relative overflow-hidden rounded-lg border bg-card">
      <MegaMendung className="pointer-events-none absolute -top-8 -right-10 w-44 text-foreground/[0.06]" />

      {/* Top call metadata row */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b bg-muted/30 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={cn(
              "inline-block size-2 rounded-full",
              isStreaming ||
                isInterviewerSpeaking ||
                realtimeAiSpeaking ||
                realtimeUserSpeaking ||
                listening
                ? "animate-pulse bg-primary"
                : "bg-muted-foreground/40",
            )}
            aria-hidden
          />
          <span>{statusLabel}</span>
        </div>

        <div className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{persona.name}</span>
          <span aria-hidden> · </span>
          <span>{persona.roleLabel}</span>
        </div>
      </div>

      {/* Main 1-on-1 stage */}
      <div className="relative flex min-h-56 flex-col items-center justify-center gap-3 px-5 py-6">
        {visualMode === "orb" ? (
          <PresenceOrb {...avatarProps} />
        ) : (
          <EditorialAvatar {...avatarProps} />
        )}

        {/* Candidate local-only PiP webcam */}
        {cameraActive ? (
          <div className="flex flex-col items-end gap-1 sm:absolute sm:right-4 sm:bottom-4">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label="Pratinjau kamera lokal"
              className="h-24 w-32 -scale-x-100 rounded-md border bg-muted object-cover shadow-xs"
            />
            <span className="max-w-32 text-right text-[11px] leading-tight text-muted-foreground">
              Hanya tampil di layarmu
            </span>
          </div>
        ) : null}

        {/* Active audio bars when mic is open */}
        {listening ||
        micTestActive ||
        (realtimeStatus === "connected" && !realtimeMuted) ? (
          <div className="flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-[11px] text-muted-foreground">
            <Mic className="size-3 text-primary" aria-hidden />
            <AudioBars level={candidateLevel} />
          </div>
        ) : null}
      </div>

      {/* Inline non-blocking Pre-Interview Green Room */}
      {preStart ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/25 px-4 py-2 text-xs">
          <span className="text-muted-foreground">
            Cek perangkat sebelum mulai:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {onToggleMicTest ? (
              <Button
                type="button"
                variant={micTestActive ? "secondary" : "outline"}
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
                variant="outline"
                size="sm"
                onClick={onToggleVisualMode}
              >
                {visualMode === "character" ? <Sparkles /> : <UserRound />}
                {visualMode === "character"
                  ? "Tampilan: Karakter"
                  : "Tampilan: Minimalis"}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Caption / Subtitle area */}
      <div className="border-t bg-background/60 px-5 py-3.5">
        {hideCaptions ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Subtitel disembunyikan — dengarkan pertanyaan interviewer.
            </span>
            {onToggleHideCaptions ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onToggleHideCaptions}
              >
                Tampilkan teks
              </Button>
            ) : null}
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-pretty">
            {interviewerQuestion ??
              "Tekan Mulai interview saat kamu sudah siap. Ambil napas sebentar."}
          </p>
        )}

        {realtimeLive && realtimeCandidateCaption.trim() ? (
          <p className="mt-2 rounded-md bg-muted/50 px-3 py-1.5 text-xs text-muted-foreground">
            Kamu: {realtimeCandidateCaption}
          </p>
        ) : null}
      </div>

      {/* Meet-style Call Control Dock */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/30 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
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
                Beralih ke mode giliran
              </Button>
            </>
          ) : (
            <>
              {voiceAvailable && !realtimeLive ? (
                <Button
                  type="button"
                  variant="ghost"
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
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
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

          {!preStart && onToggleVisualMode ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-pressed={visualMode === "orb"}
              onClick={onToggleVisualMode}
            >
              {visualMode === "character" ? <Sparkles /> : <UserRound />}
              {visualMode === "character" ? "Orb" : "Karakter"}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
