"use client";

import { MegaMendung } from "@/components/brand/mega-mendung";
import { cn } from "@/lib/utils";
import type { InterviewerAvatarProps } from "../avatar";

export function PresenceOrb({
  persona,
  activity,
  speechLevel,
  candidateLevel,
  reducedMotion = false,
}: InterviewerAvatarProps) {
  const outerScale =
    activity === "speaking"
      ? 1 + Math.min(0.28, speechLevel * 0.42)
      : activity === "listening"
        ? 1 + Math.min(0.14, candidateLevel * 0.2)
        : 1;

  const middleScale =
    activity === "speaking" ? 1 + Math.min(0.18, speechLevel * 0.26) : 1;

  return (
    <div
      aria-hidden="true"
      className="relative flex size-full flex-col items-center justify-center gap-4 overflow-hidden bg-secondary/60 px-6 py-8 dark:bg-card"
    >
      <MegaMendung className="pointer-events-none absolute -top-10 -right-12 w-56 text-foreground/[0.06]" />
      <MegaMendung className="pointer-events-none absolute -bottom-10 -left-12 w-48 rotate-180 text-foreground/[0.05]" />

      <div className="relative flex size-44 items-center justify-center sm:size-48">
        <div
          className={cn(
            "absolute inset-0 rounded-full border border-primary/20 bg-primary/5 transition-transform duration-150",
            activity === "thinking" && !reducedMotion && "animate-pulse",
          )}
          style={{ transform: `scale(${outerScale})` }}
        />
        <div
          className="absolute inset-6 rounded-full border border-primary/30 bg-primary/10 transition-transform duration-150"
          style={{ transform: `scale(${middleScale})` }}
        />
        <div className="relative flex size-24 items-center justify-center rounded-full border border-primary/45 bg-card shadow-sm">
          <span className="font-heading text-2xl font-semibold tracking-tight text-primary">
            {persona.initials}
          </span>
        </div>
      </div>

      <div className="relative text-center">
        <p className="font-heading text-base font-medium text-foreground">
          {persona.name}
        </p>
        <p className="text-xs text-muted-foreground">{persona.roleLabel}</p>
      </div>
    </div>
  );
}
