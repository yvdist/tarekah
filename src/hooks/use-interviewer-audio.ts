"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  analyzeSpeechViseme,
  type SpeechViseme,
  smoothAudioLevel,
} from "@/features/practice/avatar";

function averageBand(
  data: Uint8Array<ArrayBuffer>,
  startIndex: number,
  endIndex: number,
): number {
  const from = Math.max(0, startIndex);
  const to = Math.min(data.length, endIndex);
  if (to <= from) {
    return 0;
  }

  let total = 0;
  for (let i = from; i < to; i++) {
    total += data[i];
  }

  return total / ((to - from) * 255);
}

// Shared Web Audio AnalyserNode sampler for both Neural TTS and Realtime playback.
export function sampleAnalyserSpeech(
  analyser: AnalyserNode,
  timeData: Uint8Array<ArrayBuffer>,
  freqData: Uint8Array<ArrayBuffer>,
  previousLevel: number,
): { level: number; viseme: SpeechViseme } {
  analyser.getByteTimeDomainData(timeData);
  analyser.getByteFrequencyData(freqData);

  let sum = 0;
  for (let i = 0; i < timeData.length; i++) {
    const centered = (timeData[i] - 128) / 128;
    sum += centered * centered;
  }

  const rawRms = Math.sqrt(sum / timeData.length);
  const scaledRms = Math.min(1, rawRms * 3.2);
  const level = smoothAudioLevel(previousLevel, scaledRms);

  const count = freqData.length;
  const lowEnd = Math.max(1, Math.floor(count * 0.14));
  const midEnd = Math.max(lowEnd + 1, Math.floor(count * 0.45));
  const highEnd = Math.max(midEnd + 1, Math.floor(count * 0.85));

  const viseme = analyzeSpeechViseme({
    rms: level,
    lowEnergy: averageBand(freqData, 0, lowEnd),
    midEnergy: averageBand(freqData, lowEnd, midEnd),
    highEnergy: averageBand(freqData, midEnd, highEnd),
  });

  return { level, viseme };
}

function decodeBase64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Plays Turn-Based Neural TTS audio via Web Audio AnalyserNode for real-time
// lip-sync, falling back cleanly to HTMLAudioElement if decodeAudioData fails.
export function useInterviewerAudio() {
  const [speaking, setSpeaking] = useState(false);
  const [level, setLevel] = useState(0);
  const [viseme, setViseme] = useState<SpeechViseme>("closed");

  const contextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const levelRef = useRef(0);
  const playIdRef = useRef(0);

  const stop = useCallback(() => {
    playIdRef.current += 1;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (sourceRef.current) {
      try {
        sourceRef.current.onended = null;
        sourceRef.current.stop();
        sourceRef.current.disconnect();
      } catch {
        // Ignore already-stopped source.
      }
      sourceRef.current = null;
    }

    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.onended = null;
      fallbackAudioRef.current.onerror = null;
      fallbackAudioRef.current.pause();
      fallbackAudioRef.current = null;
    }

    levelRef.current = 0;
    setLevel(0);
    setViseme("closed");
    setSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      stop();
      if (contextRef.current) {
        void contextRef.current.close().catch(() => {});
        contextRef.current = null;
      }
    };
  }, [stop]);

  const playBase64 = useCallback(
    async (audioBase64: string, mediaType: string): Promise<boolean> => {
      stop();
      const currentPlayId = playIdRef.current;

      if (typeof AudioContext !== "undefined") {
        try {
          let ctx = contextRef.current;
          if (!ctx) {
            ctx = new AudioContext();
            contextRef.current = ctx;
          }

          if (ctx.state === "suspended") {
            await ctx.resume();
          }

          const arrayBuffer = decodeBase64ToArrayBuffer(audioBase64);
          const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

          if (currentPlayId !== playIdRef.current) {
            return false;
          }

          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.65;
          analyser.connect(ctx.destination);

          const source = ctx.createBufferSource();
          source.buffer = audioBuffer;
          source.connect(analyser);
          sourceRef.current = source;

          const timeData = new Uint8Array(analyser.frequencyBinCount);
          const freqData = new Uint8Array(analyser.frequencyBinCount);

          const tick = () => {
            if (currentPlayId !== playIdRef.current) {
              return;
            }
            const next = sampleAnalyserSpeech(
              analyser,
              timeData,
              freqData,
              levelRef.current,
            );
            levelRef.current = next.level;
            setLevel(next.level);
            setViseme(next.viseme);
            rafRef.current = requestAnimationFrame(tick);
          };

          source.onended = () => {
            if (currentPlayId === playIdRef.current) {
              stop();
            }
          };

          setSpeaking(true);
          source.start(0);
          rafRef.current = requestAnimationFrame(tick);
          return true;
        } catch {
          // Fall back to HTMLAudioElement cleanly below.
        }
      }

      if (currentPlayId !== playIdRef.current || typeof Audio === "undefined") {
        return false;
      }

      return new Promise<boolean>((resolve) => {
        const audio = new Audio(`data:${mediaType};base64,${audioBase64}`);
        fallbackAudioRef.current = audio;

        const startFallbackLoop = () => {
          const startedAt = performance.now();
          const tick = (now: number) => {
            if (currentPlayId !== playIdRef.current) {
              return;
            }
            const elapsed = (now - startedAt) / 1000;
            const pulse =
              0.22 + 0.18 * Math.abs(Math.sin(elapsed * Math.PI * 3.8));
            levelRef.current = pulse;
            setLevel(pulse);
            setViseme(
              pulse > 0.32 ? "wide" : pulse > 0.22 ? "medium" : "narrow",
            );
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        };

        audio.onended = () => {
          if (currentPlayId === playIdRef.current) {
            stop();
          }
        };
        audio.onerror = () => {
          if (currentPlayId === playIdRef.current) {
            stop();
          }
          resolve(false);
        };

        setSpeaking(true);
        audio
          .play()
          .then(() => {
            if (currentPlayId === playIdRef.current) {
              startFallbackLoop();
              resolve(true);
            } else {
              resolve(false);
            }
          })
          .catch(() => {
            if (currentPlayId === playIdRef.current) {
              stop();
            }
            resolve(false);
          });
      });
    },
    [stop],
  );

  return { speaking, level, viseme, playBase64, stop };
}
