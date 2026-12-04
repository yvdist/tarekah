"use client";

import { useEffect, useState } from "react";

// Reads microphone input level (0..1) while `active` is true, for a subtle
// visual indicator in the Interview Room. Falls back to 0 when unsupported.
export function useAudioLevel(active: boolean) {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (
      !active ||
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof AudioContext === "undefined"
    ) {
      return;
    }

    let cancelled = false;
    let frame = 0;
    let stream: MediaStream | null = null;
    let context: AudioContext | null = null;

    async function setup() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        context = new AudioContext();
        const source = context.createMediaStreamSource(stream);
        const analyser = context.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);

        const tick = () => {
          if (cancelled) {
            return;
          }

          analyser.getByteTimeDomainData(data);

          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const centered = (data[i] - 128) / 128;
            sum += centered * centered;
          }

          const rms = Math.sqrt(sum / data.length);
          setLevel(Math.min(1, rms * 3.5));
          frame = requestAnimationFrame(tick);
        };

        frame = requestAnimationFrame(tick);
      } catch {
        setLevel(0);
      }
    }

    void setup();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      setLevel(0);
      stream?.getTracks().forEach((track) => track.stop());
      void context?.close();
    };
  }, [active]);

  return active ? level : 0;
}
