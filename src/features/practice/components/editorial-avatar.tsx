"use client";

import { useEffect, useState } from "react";
import {
  computeActiveListeningNod,
  type InterviewerAvatarProps,
  type SpeechViseme,
} from "../avatar";

type PersonaAppearance = {
  skin: string;
  skinShadow: string;
  hair: string;
  outfit: string;
  outfitAccent: string;
  backdropClass: string;
  glasses: boolean;
  hairStyle: "shoulder" | "short" | "bob";
};

const PERSONA_APPEARANCE: Record<
  InterviewerAvatarProps["persona"]["id"],
  PersonaAppearance
> = {
  rani: {
    skin: "#E8C3A4",
    skinShadow: "#D7AC89",
    hair: "#2D2520",
    outfit: "#3A3768",
    outfitAccent: "#ECEAF8",
    backdropClass: "fill-primary/10",
    glasses: false,
    hairStyle: "shoulder",
  },
  bima: {
    skin: "#DFB693",
    skinShadow: "#CC9F7A",
    hair: "#262322",
    outfit: "#3D4657",
    outfitAccent: "#E7E1D5",
    backdropClass: "fill-primary/10",
    glasses: true,
    hairStyle: "short",
  },
  nadia: {
    skin: "#ECCAB0",
    skinShadow: "#DAB294",
    hair: "#2B2120",
    outfit: "#2E2A75",
    outfitAccent: "#F3EEE3",
    backdropClass: "fill-primary/10",
    glasses: false,
    hairStyle: "bob",
  },
};

function MouthShape({ viseme }: { viseme: SpeechViseme }) {
  switch (viseme) {
    case "closed":
      return (
        <path
          d="M 81 107 Q 90 111 99 107"
          fill="none"
          stroke="#5B3B31"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      );
    case "narrow":
      return (
        <ellipse
          cx="90"
          cy="108"
          rx="6.5"
          ry="2"
          fill="#6A3E36"
          stroke="#5B3B31"
          strokeWidth="1.4"
        />
      );
    case "medium":
      return (
        <g>
          <path
            d="M 82 106 Q 90 105 98 106 Q 97 112 90 112 Q 83 112 82 106 Z"
            fill="#6A3E36"
            stroke="#5B3B31"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M 84.5 106.5 Q 90 106 95.5 106.5"
            fill="none"
            stroke="#FAF7F0"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </g>
      );
    case "wide":
      return (
        <g>
          <path
            d="M 80 105 Q 90 104 100 105 Q 99 115.5 90 115.5 Q 81 115.5 80 105 Z"
            fill="#5C322B"
            stroke="#5B3B31"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M 83 106 Q 90 105.5 97 106"
            fill="none"
            stroke="#FAF7F0"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <ellipse cx="90" cy="113" rx="4.5" ry="1.6" fill="#A65E56" />
        </g>
      );
    case "round":
      return (
        <ellipse
          cx="90"
          cy="109"
          rx="4.6"
          ry="5.2"
          fill="#5C322B"
          stroke="#5B3B31"
          strokeWidth="1.4"
        />
      );
  }
}

export function EditorialAvatar({
  persona,
  activity,
  viseme,
  speechLevel,
  candidateLevel,
  reducedMotion = false,
}: InterviewerAvatarProps) {
  const [blinking, setBlinking] = useState(false);
  const [nodOffset, setNodOffset] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }

    let openTimer: ReturnType<typeof setTimeout> | null = null;
    let blinkTimer: ReturnType<typeof setTimeout> | null = null;

    const schedule = () => {
      const delay = 3200 + Math.floor(Math.random() * 2600);
      blinkTimer = setTimeout(() => {
        setBlinking(true);
        openTimer = setTimeout(() => {
          setBlinking(false);
          schedule();
        }, 140);
      }, delay);
    };

    schedule();

    return () => {
      if (blinkTimer) {
        clearTimeout(blinkTimer);
      }
      if (openTimer) {
        clearTimeout(openTimer);
      }
    };
  }, [reducedMotion]);

  const shouldNod =
    activity === "listening" && candidateLevel > 0.12 && !reducedMotion;

  useEffect(() => {
    if (!shouldNod) {
      return;
    }

    let frame = 0;
    const tick = () => {
      setNodOffset(
        computeActiveListeningNod(candidateLevel, performance.now()),
      );
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
    };
  }, [candidateLevel, shouldNod]);

  const appearance = PERSONA_APPEARANCE[persona.id];
  const isBlinking = !reducedMotion && blinking;
  const effectiveNod = shouldNod ? nodOffset : 0;
  const ringScale =
    activity === "speaking" ? 1 + Math.min(0.12, speechLevel * 0.14) : 1;
  const eyeOffsetY = activity === "thinking" && !reducedMotion ? -1.2 : 0;
  const jawDrop =
    viseme === "wide"
      ? 1.8
      : viseme === "medium" || viseme === "round"
        ? 0.9
        : 0;

  return (
    <div
      aria-hidden="true"
      className="relative flex size-40 items-center justify-center sm:size-44"
    >
      <div
        className={`pointer-events-none absolute inset-2 rounded-full border border-primary/25 transition-transform duration-150 ${
          activity === "thinking" && !reducedMotion
            ? "animate-pulse bg-primary/10"
            : "bg-primary/5"
        }`}
        style={{ transform: `scale(${ringScale})` }}
      />

      <svg
        viewBox="0 0 180 180"
        focusable="false"
        className="relative size-full select-none"
      >
        <defs>
          <clipPath id={`avatar-clip-${persona.id}`}>
            <circle cx="90" cy="90" r="76" />
          </clipPath>
        </defs>

        <circle
          cx="90"
          cy="90"
          r="76"
          className={appearance.backdropClass}
          stroke="currentColor"
          strokeOpacity="0.12"
          strokeWidth="1.5"
        />

        <g clipPath={`url(#avatar-clip-${persona.id})`}>
          {/* Shoulders & outfit */}
          <path
            d="M 30 176 C 32 142 56 130 90 130 C 124 130 148 142 150 176 Z"
            fill={appearance.outfit}
          />
          {/* Collar / shirt detail */}
          <path
            d="M 74 131 L 90 150 L 106 131 Z"
            fill={appearance.outfitAccent}
          />

          {/* Neck */}
          <rect
            x="79"
            y="112"
            width="22"
            height="25"
            rx="9"
            fill={appearance.skinShadow}
          />

          {/* Head group with subtle active-listening nod */}
          <g transform={`translate(0 ${effectiveNod})`}>
            {/* Back hair for shoulder/bob styles */}
            {appearance.hairStyle === "shoulder" ? (
              <path
                d="M 55 76 C 53 108 56 132 68 142 L 112 142 C 124 132 127 108 125 76 C 124 52 109 42 90 42 C 71 42 56 52 55 76 Z"
                fill={appearance.hair}
              />
            ) : appearance.hairStyle === "bob" ? (
              <path
                d="M 56 76 C 55 102 58 118 66 125 L 114 125 C 122 118 125 102 124 76 C 123 52 109 42 90 42 C 71 42 57 52 56 76 Z"
                fill={appearance.hair}
              />
            ) : null}

            {/* Ears */}
            <circle cx="59" cy="88" r="6" fill={appearance.skinShadow} />
            <circle cx="121" cy="88" r="6" fill={appearance.skinShadow} />

            {/* Face */}
            <path
              d={
                jawDrop > 0
                  ? `M 61 76 C 61 54 74 47 90 47 C 106 47 119 54 119 76 C 119 98 106 ${119 + jawDrop} 90 ${119 + jawDrop} C 74 ${119 + jawDrop} 61 98 61 76 Z`
                  : "M 61 76 C 61 54 74 47 90 47 C 106 47 119 54 119 76 C 119 98 106 119 90 119 C 74 119 61 98 61 76 Z"
              }
              fill={appearance.skin}
            />

            {/* Top hair */}
            {appearance.hairStyle === "short" ? (
              <path
                d="M 59 75 C 58 51 72 41 90 41 C 108 41 122 51 121 75 C 117 61 107 55 90 56 C 74 56 63 62 59 75 Z"
                fill={appearance.hair}
              />
            ) : (
              <path
                d="M 59 77 C 59 52 72 42 90 42 C 108 42 121 52 121 77 C 115 64 106 58 95 57 C 82 56 71 63 59 77 Z"
                fill={appearance.hair}
              />
            )}

            {/* Eyebrows */}
            <path
              d="M 70 73 Q 76 70 82 72.5"
              fill="none"
              stroke={appearance.hair}
              strokeWidth="2.1"
              strokeLinecap="round"
              transform={shouldNod ? "translate(0 -0.8)" : undefined}
            />
            <path
              d="M 98 72.5 Q 104 70 110 73"
              fill="none"
              stroke={appearance.hair}
              strokeWidth="2.1"
              strokeLinecap="round"
              transform={shouldNod ? "translate(0 -0.8)" : undefined}
            />

            {/* Eyes */}
            {isBlinking ? (
              <g stroke="#2C2522" strokeWidth="1.9" strokeLinecap="round">
                <path d="M 72 83 Q 76 85 80 83" fill="none" />
                <path d="M 100 83 Q 104 85 108 83" fill="none" />
              </g>
            ) : (
              <g transform={`translate(0 ${eyeOffsetY})`}>
                <circle cx="76" cy="83" r="3" fill="#2C2522" />
                <circle cx="104" cy="83" r="3" fill="#2C2522" />
                <circle cx="77" cy="82" r="0.9" fill="#FFFFFF" />
                <circle cx="105" cy="82" r="0.9" fill="#FFFFFF" />
              </g>
            )}

            {/* Subtle eyewear for Bima */}
            {appearance.glasses ? (
              <g
                fill="none"
                stroke="#3A3768"
                strokeOpacity="0.72"
                strokeWidth="1.4"
              >
                <rect x="67.5" y="77.5" width="17" height="11" rx="3.5" />
                <rect x="95.5" y="77.5" width="17" height="11" rx="3.5" />
                <line x1="84.5" y1="82.5" x2="95.5" y2="82.5" />
              </g>
            ) : null}

            {/* Subtle nose */}
            <path
              d="M 90 85 Q 88 94 92 96"
              fill="none"
              stroke={appearance.skinShadow}
              strokeWidth="1.7"
              strokeLinecap="round"
            />

            {/* Mouth / real-time viseme */}
            <MouthShape viseme={viseme} />
          </g>
        </g>
      </svg>
    </div>
  );
}
