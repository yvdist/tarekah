"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// Local-only camera preview for self-view in the Interview Room.
// Never records or transmits any video frames off the device.
export function useLocalCamera() {
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stop = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    setStream(null);
    setActive(false);
  }, []);

  const start = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError("Browser ini belum mendukung akses kamera.");
      return;
    }

    setError(null);
    setStarting(true);

    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });

      streamRef.current = media;
      setStream(media);
      setActive(true);
    } catch {
      setError(
        "Izin kamera ditolak atau kamera tidak ditemukan. Kamu tetap bisa lanjut tanpa kamera.",
      );
      stop();
    } finally {
      setStarting(false);
    }
  }, [stop]);

  const toggle = useCallback(() => {
    if (active) {
      stop();
    } else {
      void start();
    }
  }, [active, start, stop]);

  useEffect(() => () => stop(), [stop]);

  return { active, starting, error, stream, start, stop, toggle };
}
