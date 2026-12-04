import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { SpeechViseme } from "@/features/practice/avatar";
import { pickVoice, splitForSpeech } from "@/lib/speech";

// About fourteen seconds of speech at an unhurried pace.
const UTTERANCE_MAX_LENGTH = 180;

const hasSynthesis = () => "speechSynthesis" in window;

// Voices load after the page does, and the list is a new array on every read:
// the snapshot is their languages as one string, which compares by value.
function subscribeToVoices(listener: () => void) {
  if (!hasSynthesis()) {
    return () => {};
  }

  window.speechSynthesis.addEventListener("voiceschanged", listener);

  return () =>
    window.speechSynthesis.removeEventListener("voiceschanged", listener);
}

const voiceLanguages = () =>
  hasSynthesis()
    ? window.speechSynthesis
        .getVoices()
        .map((voice) => voice.lang)
        .join(",")
    : "";

// Reads text aloud in a locale with one of the browser's voices. `available`
// is false until a voice for the locale is known to exist, and on the server.
export function useSpeechSynthesis(locale: string) {
  const [speaking, setSpeaking] = useState(false);
  const [level, setLevel] = useState(0);
  const [viseme, setViseme] = useState<SpeechViseme>("closed");

  const generationRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const boundaryBoostRef = useRef(0);

  const languages = useSyncExternalStore(
    subscribeToVoices,
    voiceLanguages,
    () => "",
  );
  const available =
    pickVoice(
      languages
        .split(",")
        .filter(Boolean)
        .map((lang) => ({ lang, localService: false })),
      locale,
    ) !== null;

  const stopCadence = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    boundaryBoostRef.current = 0;
    setSpeaking(false);
    setLevel(0);
    setViseme("closed");
  }, []);

  const startCadence = useCallback((gen: number) => {
    if (rafRef.current !== null) {
      return;
    }
    const startedAt = performance.now();
    const tick = (now: number) => {
      if (generationRef.current !== gen) {
        rafRef.current = null;
        return;
      }
      const elapsed = (now - startedAt) / 1000;
      const baseWave =
        0.18 + 0.16 * Math.abs(Math.sin(elapsed * Math.PI * 3.6));
      const nextLevel = Math.min(0.55, baseWave + boundaryBoostRef.current);
      boundaryBoostRef.current *= 0.85;

      setLevel(nextLevel);
      setViseme(
        nextLevel > 0.34
          ? "wide"
          : nextLevel > 0.23
            ? "medium"
            : nextLevel > 0.12
              ? "narrow"
              : "closed",
      );
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const cancel = useCallback(() => {
    generationRef.current += 1;
    stopCadence();
    if (hasSynthesis()) {
      window.speechSynthesis.cancel();
    }
  }, [stopCadence]);

  // Replaces whatever is being said.
  const speak = useCallback(
    (text: string) => {
      if (!hasSynthesis()) {
        return;
      }

      const voice = pickVoice(window.speechSynthesis.getVoices(), locale);

      if (!voice) {
        return;
      }

      generationRef.current += 1;
      const gen = generationRef.current;

      window.speechSynthesis.cancel();

      const chunks = splitForSpeech(text, UTTERANCE_MAX_LENGTH);
      if (chunks.length === 0) {
        stopCadence();
        return;
      }

      chunks.forEach((chunk, index) => {
        const utterance = new SpeechSynthesisUtterance(chunk);

        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.onstart = () => {
          if (generationRef.current !== gen) {
            return;
          }
          setSpeaking(true);
          startCadence(gen);
        };
        utterance.onboundary = () => {
          if (generationRef.current === gen) {
            boundaryBoostRef.current = 0.22;
          }
        };
        if (index === chunks.length - 1) {
          utterance.onend = () => {
            if (generationRef.current === gen) {
              stopCadence();
            }
          };
          utterance.onerror = () => {
            if (generationRef.current === gen) {
              stopCadence();
            }
          };
        }
        window.speechSynthesis.speak(utterance);
      });
    },
    [locale, startCadence, stopCadence],
  );

  // Nothing goes on talking after the page that asked for it is gone.
  useEffect(
    () => () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (hasSynthesis()) {
        window.speechSynthesis.cancel();
      }
    },
    [],
  );

  return { available, speaking, level, viseme, speak, cancel };
}
