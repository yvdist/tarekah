"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import type { InterviewerAvatarProps, SpeechViseme } from "../avatar";

const VISEME_WEIGHTS: Record<SpeechViseme, readonly number[]> = {
  closed: [0.18, 0.18, 0.18, 0.18, 0.18],
  narrow: [0.3, 0.55, 0.72, 0.45, 0.25],
  medium: [0.45, 0.8, 0.95, 0.7, 0.4],
  wide: [0.65, 0.95, 1, 0.9, 0.58],
  round: [0.5, 0.85, 0.78, 0.85, 0.45],
};

export function EditorialAvatar({
  persona,
  activity,
  viseme,
  speechLevel,
  candidateLevel,
  reducedMotion = false,
}: InterviewerAvatarProps) {
  const isSpeaking = activity === "speaking";
  const isListening = activity === "listening" && candidateLevel > 0.12;
  const isThinking = activity === "thinking";
  const weights = VISEME_WEIGHTS[viseme];
  const barScale = isSpeaking
    ? Math.max(0.28, Math.min(1, speechLevel * 2.2))
    : 0;

  return (
    <div className="relative size-full overflow-hidden bg-secondary">
      <Image
        src={persona.portraitSrc}
        alt={persona.portraitAlt}
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 60vw"
        className={cn(
          "object-cover object-center transition-transform duration-500 ease-out",
          !reducedMotion && isListening && "scale-[1.018]",
          !reducedMotion && isSpeaking && "scale-[1.008]",
        )}
      />

      {/* Soft top & bottom scrim for WCAG AA legibility of overlaid pills */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30"
      />

      {/* Active speaker nila ring */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 rounded-xl transition-all duration-150",
          isSpeaking && "ring-2 ring-primary/90 ring-inset",
          isThinking &&
            !reducedMotion &&
            "animate-pulse ring-1 ring-primary/50 ring-inset",
        )}
        style={
          isSpeaking
            ? {
                boxShadow: `inset 0 0 ${Math.round(14 + speechLevel * 22)}px rgba(74, 67, 176, 0.35)`,
              }
            : undefined
        }
      />

      {/* Bottom-left nameplate pill with live 5-bar audio equalizer */}
      <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2.5 rounded-lg bg-black/60 px-3 py-1.5 text-white backdrop-blur-xs">
        <div className="flex flex-col leading-tight">
          <span className="text-xs font-medium">{persona.name}</span>
          <span className="text-[11px] text-white/75">{persona.roleLabel}</span>
        </div>

        {isSpeaking ? (
          <div aria-hidden className="flex h-3.5 items-end gap-0.5 pl-1">
            {weights.map((weight, idx) => (
              <span
                key={idx}
                className="w-0.5 rounded-full bg-white transition-all duration-75"
                style={{
                  height: `${Math.max(22, Math.round(weight * barScale * 100))}%`,
                }}
              />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
