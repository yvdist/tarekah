"use client";

import type { InterviewerAvatarProps } from "../avatar";
import { cn } from "@/lib/utils";

export function PresenceOrb({
  persona,
  activity,
  speechLevel,
  candidateLevel,
  reducedMotion = false,
}: InterviewerAvatarProps) {
  const outerScale =
    activity === "speaking"
      ? 1 + Math.min(0.24, speechLevel * 0.35)
      : activity === "listening"
        ? 1 + Math.min(0.12, candidateLevel * 0.16)
        : 1;

  const innerScale =
    activity === "speaking" ? 1 + Math.min(0.14, speechLevel * 0.2) : 1;

  return (
    <div
      aria-hidden="true"
      className="relative flex size-40 items-center justify-center sm:size-44"
    >
      <div
        className={cn(
          "absolute inset-2 rounded-full border border-primary/20 bg-primary/5 transition-transform duration-150",
          activity === "thinking" && !reducedMotion && "animate-pulse",
        )}
        style={{ transform: `scale(${outerScale})` }}
      />
      <div
        className="absolute inset-7 rounded-full border border-primary/30 bg-primary/10 transition-transform duration-150"
        style={{ transform: `scale(${innerScale})` }}
      />
      <div className="relative flex size-20 items-center justify-center rounded-full border border-primary/40 bg-card shadow-xs">
        <span className="font-heading text-xl font-semibold tracking-tight text-primary">
          {persona.initials}
        </span>
      </div>
    </div>
  );
}
