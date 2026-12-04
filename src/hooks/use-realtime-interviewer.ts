"use client";

import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import {
  experimental_decodeRealtimeAudio,
  experimental_encodeRealtimeAudio,
  experimental_resampleAudio,
} from "ai";
import { useCallback, useEffect, useRef, useState } from "react";
import type {
  RealtimeProvider,
  RealtimeSessionBootstrap,
} from "@/features/ai/realtime";
import type { SpeechViseme } from "@/features/practice/avatar";
import { sampleAnalyserSpeech } from "./use-interviewer-audio";

export type RealtimeConnectionStatus =
  "idle" | "connecting" | "connected" | "error";

export type CompletedRealtimeTurn = {
  role: "interviewer" | "candidate";
  content: string;
  scratchpad?: string | null;
};

type UseRealtimeInterviewerOptions = {
  onTurnCompleted: (turn: CompletedRealtimeTurn) => void;
  onFallback?: (reason: string) => void;
};

const MIC_ERROR_MESSAGE =
  "Izin mikrofon ditolak atau tidak tersedia. Kamu bisa lanjutkan dengan mode giliran biasa.";

const CONNECTION_ERROR_MESSAGE =
  "Koneksi suara langsung terputus. Beralih ke mode giliran biasa.";

export function useRealtimeInterviewer({
  onTurnCompleted,
  onFallback,
}: UseRealtimeInterviewerOptions) {
  const [status, setStatus] = useState<RealtimeConnectionStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<RealtimeProvider | null>(null);
  const [muted, setMuted] = useState(false);
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [aiAudioLevel, setAiAudioLevel] = useState(0);
  const [aiViseme, setAiViseme] = useState<SpeechViseme>("closed");
  const [userSpeaking, setUserSpeaking] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [liveInterviewerText, setLiveInterviewerText] = useState("");
  const [liveCandidateText, setLiveCandidateText] = useState("");

  const onTurnCompletedRef = useRef(onTurnCompleted);
  const onFallbackRef = useRef(onFallback);

  useEffect(() => {
    onTurnCompletedRef.current = onTurnCompleted;
  }, [onTurnCompleted]);

  useEffect(() => {
    onFallbackRef.current = onFallback;
  }, [onFallback]);

  const wsRef = useRef<WebSocket | null>(null);
  const modelRef = useRef<
    | ReturnType<typeof google.experimental_realtime>
    | ReturnType<typeof openai.experimental_realtime>
    | null
  >(null);
  const bootstrapRef = useRef<RealtimeSessionBootstrap | null>(null);
  const mutedRef = useRef(false);

  const micStreamRef = useRef<MediaStream | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const playbackAnalyserRef = useRef<AnalyserNode | null>(null);
  const playbackRafRef = useRef<number | null>(null);
  const playbackLevelRef = useRef(0);
  const nextPlaybackTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const sessionStartedRef = useRef(false);
  const interviewerDraftRef = useRef("");
  const candidateDraftRef = useRef<{ itemId: string; text: string } | null>(
    null,
  );
  const pendingScratchpadRef = useRef<string | null>(null);
  const intentionalCloseRef = useRef(false);

  const stopPlayback = useCallback(() => {
    if (playbackRafRef.current !== null) {
      cancelAnimationFrame(playbackRafRef.current);
      playbackRafRef.current = null;
    }

    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Ignore already-stopped nodes.
      }
    }
    activeSourcesRef.current.clear();
    if (playbackCtxRef.current) {
      nextPlaybackTimeRef.current = playbackCtxRef.current.currentTime;
    }
    playbackLevelRef.current = 0;
    setAiAudioLevel(0);
    setAiViseme("closed");
    setAiSpeaking(false);
  }, []);

  const flushCandidateDraft = useCallback(() => {
    const draft = candidateDraftRef.current;
    if (!draft) {
      return;
    }
    candidateDraftRef.current = null;
    setLiveCandidateText("");
    const trimmed = draft.text.trim();
    if (trimmed) {
      const scratchpad = pendingScratchpadRef.current;
      pendingScratchpadRef.current = null;
      onTurnCompletedRef.current({
        role: "candidate",
        content: trimmed,
        scratchpad,
      });
    }
  }, []);

  const flushInterviewerDraft = useCallback(() => {
    const trimmed = interviewerDraftRef.current.trim();
    interviewerDraftRef.current = "";
    setLiveInterviewerText("");
    if (trimmed) {
      onTurnCompletedRef.current({
        role: "interviewer",
        content: trimmed,
      });
    }
  }, []);

  const teardownMediaAndSocket = useCallback(() => {
    stopPlayback();

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (captureCtxRef.current) {
      void captureCtxRef.current.close().catch(() => {});
      captureCtxRef.current = null;
    }

    if (playbackCtxRef.current) {
      void playbackCtxRef.current.close().catch(() => {});
      playbackCtxRef.current = null;
      playbackAnalyserRef.current = null;
    }

    if (micStreamRef.current) {
      for (const track of micStreamRef.current.getTracks()) {
        track.stop();
      }
      micStreamRef.current = null;
    }

    if (wsRef.current) {
      const socket = wsRef.current;
      wsRef.current = null;
      socket.onopen = null;
      socket.onmessage = null;
      socket.onerror = null;
      socket.onclose = null;
      if (
        socket.readyState === WebSocket.OPEN ||
        socket.readyState === WebSocket.CONNECTING
      ) {
        socket.close();
      }
    }

    setAudioLevel(0);
    setUserSpeaking(false);
  }, [stopPlayback]);

  const disconnect = useCallback(() => {
    intentionalCloseRef.current = true;
    flushCandidateDraft();
    flushInterviewerDraft();
    teardownMediaAndSocket();
    modelRef.current = null;
    bootstrapRef.current = null;
    sessionStartedRef.current = false;
    setStatus("idle");
  }, [flushCandidateDraft, flushInterviewerDraft, teardownMediaAndSocket]);

  useEffect(() => {
    return () => {
      intentionalCloseRef.current = true;
      teardownMediaAndSocket();
    };
  }, [teardownMediaAndSocket]);

  const sendClientEvent = useCallback((event: unknown) => {
    const ws = wsRef.current;
    const model = modelRef.current;
    if (!ws || !model || ws.readyState !== WebSocket.OPEN) {
      return;
    }
    const serialized = model.serializeClientEvent(
      event as Parameters<typeof model.serializeClientEvent>[0],
    );
    if (serialized != null) {
      ws.send(JSON.stringify(serialized));
    }
  }, []);

  const startPlaybackTelemetry = useCallback(() => {
    if (playbackRafRef.current !== null || !playbackAnalyserRef.current) {
      return;
    }

    const analyser = playbackAnalyserRef.current;
    const timeData = new Uint8Array(analyser.frequencyBinCount);
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const tick = () => {
      if (activeSourcesRef.current.size === 0 || !playbackAnalyserRef.current) {
        playbackRafRef.current = null;
        playbackLevelRef.current = 0;
        setAiAudioLevel(0);
        setAiViseme("closed");
        return;
      }

      const next = sampleAnalyserSpeech(
        analyser,
        timeData,
        freqData,
        playbackLevelRef.current,
      );
      playbackLevelRef.current = next.level;
      setAiAudioLevel(next.level);
      setAiViseme(next.viseme);
      playbackRafRef.current = requestAnimationFrame(tick);
    };

    playbackRafRef.current = requestAnimationFrame(tick);
  }, []);

  const scheduleAudioChunk = useCallback(
    (base64Audio: string, sampleRate: number) => {
      let ctx = playbackCtxRef.current;
      if (!ctx) {
        ctx = new AudioContext({ sampleRate });
        playbackCtxRef.current = ctx;
        nextPlaybackTimeRef.current = ctx.currentTime;
      }

      let analyser = playbackAnalyserRef.current;
      if (!analyser) {
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.65;
        analyser.connect(ctx.destination);
        playbackAnalyserRef.current = analyser;
      }

      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {});
      }

      const samples = experimental_decodeRealtimeAudio(base64Audio);
      if (samples.length === 0) {
        return;
      }

      const buffer = ctx.createBuffer(1, samples.length, sampleRate);
      buffer.getChannelData(0).set(samples);

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(analyser);

      const startAt = Math.max(ctx.currentTime, nextPlaybackTimeRef.current);
      source.start(startAt);
      nextPlaybackTimeRef.current = startAt + buffer.duration;

      activeSourcesRef.current.add(source);
      setAiSpeaking(true);
      startPlaybackTelemetry();

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (activeSourcesRef.current.size === 0) {
          if (playbackRafRef.current !== null) {
            cancelAnimationFrame(playbackRafRef.current);
            playbackRafRef.current = null;
          }
          playbackLevelRef.current = 0;
          setAiAudioLevel(0);
          setAiViseme("closed");
          setAiSpeaking(false);
        }
      };
    },
    [startPlaybackTelemetry],
  );

  const connect = useCallback(
    async (bootstrap: RealtimeSessionBootstrap) => {
      intentionalCloseRef.current = false;
      teardownMediaAndSocket();
      interviewerDraftRef.current = "";
      candidateDraftRef.current = null;
      pendingScratchpadRef.current = null;
      sessionStartedRef.current = false;
      mutedRef.current = false;

      setMuted(false);
      setError(null);
      setProvider(bootstrap.provider);
      setLiveInterviewerText("");
      setLiveCandidateText("");
      setStatus("connecting");
      bootstrapRef.current = bootstrap;

      if (bootstrap.fake) {
        setStatus("connected");
        onTurnCompletedRef.current({
          role: "interviewer",
          content:
            "Halo, selamat datang di ruang suara langsung. Boleh ceritakan sedikit tentang pengalaman terakhirmu?",
        });
        return;
      }

      if (!navigator.mediaDevices?.getUserMedia) {
        setError(MIC_ERROR_MESSAGE);
        setStatus("error");
        onFallbackRef.current?.(MIC_ERROR_MESSAGE);
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
      } catch {
        setError(MIC_ERROR_MESSAGE);
        setStatus("error");
        onFallbackRef.current?.(MIC_ERROR_MESSAGE);
        return;
      }

      micStreamRef.current = stream;

      const model =
        bootstrap.provider === "google"
          ? google.experimental_realtime(bootstrap.modelId)
          : openai.experimental_realtime(bootstrap.modelId, {
              api: "realtime",
            });
      modelRef.current = model;

      const wsConfig = model.getWebSocketConfig?.({
        token: bootstrap.token,
        url: bootstrap.url,
      }) ?? { url: bootstrap.url };

      const ws = new WebSocket(wsConfig.url, wsConfig.protocols);
      wsRef.current = ws;

      ws.onopen = () => {
        sendClientEvent({
          type: "session-update",
          config: {
            instructions: bootstrap.instructions,
            voice: bootstrap.voice,
            outputModalities: ["audio"],
            inputAudioFormat: {
              type: "audio/pcm",
              rate: bootstrap.inputSampleRate,
            },
            outputAudioFormat: {
              type: "audio/pcm",
              rate: bootstrap.outputSampleRate,
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            turnDetection: { type: "server-vad", silenceDurationMs: 700 },
          },
        });

        try {
          const captureCtx = new AudioContext();
          captureCtxRef.current = captureCtx;
          const source = captureCtx.createMediaStreamSource(stream);
          const processor = captureCtx.createScriptProcessor(4096, 1, 1);
          processorRef.current = processor;

          // Zero-gain node prevents local mic playback while keeping ScriptProcessor active.
          const silentGain = captureCtx.createGain();
          silentGain.gain.value = 0;

          processor.onaudioprocess = (audioEvent) => {
            const inputData = audioEvent.inputBuffer.getChannelData(0);

            let sum = 0;
            for (let i = 0; i < inputData.length; i++) {
              sum += inputData[i] * inputData[i];
            }
            const rms = Math.sqrt(sum / inputData.length);
            setAudioLevel(
              mutedRef.current ? 0 : Math.min(1, Number((rms * 4).toFixed(2))),
            );

            if (mutedRef.current || ws.readyState !== WebSocket.OPEN) {
              return;
            }

            const resampled = experimental_resampleAudio(
              inputData,
              captureCtx.sampleRate,
              bootstrap.inputSampleRate,
            );
            const encoded = experimental_encodeRealtimeAudio(resampled);
            sendClientEvent({
              type: "input-audio-append",
              audio: encoded,
            });
          };

          source.connect(processor);
          processor.connect(silentGain);
          silentGain.connect(captureCtx.destination);
        } catch {
          setError(MIC_ERROR_MESSAGE);
          setStatus("error");
          teardownMediaAndSocket();
          onFallbackRef.current?.(MIC_ERROR_MESSAGE);
          return;
        }

        setStatus("connected");
      };

      ws.onmessage = async (messageEvent) => {
        let rawText: string;
        if (typeof messageEvent.data === "string") {
          rawText = messageEvent.data;
        } else if (messageEvent.data instanceof Blob) {
          rawText = await messageEvent.data.text();
        } else {
          return;
        }

        let parsedJson: unknown;
        try {
          parsedJson = JSON.parse(rawText);
        } catch {
          return;
        }

        const parsed = model.parseServerEvent(parsedJson);
        const events = Array.isArray(parsed) ? parsed : [parsed];

        for (const event of events) {
          switch (event.type) {
            case "session-created": {
              if (!sessionStartedRef.current) {
                sessionStartedRef.current = true;
                sendClientEvent({
                  type: "conversation-item-create",
                  item: {
                    type: "text-message",
                    role: "user",
                    text: bootstrap.openingContext,
                  },
                });
                if (bootstrap.provider === "openai") {
                  sendClientEvent({ type: "response-create" });
                }
              }
              break;
            }
            case "speech-started": {
              stopPlayback();
              setUserSpeaking(true);
              break;
            }
            case "speech-stopped": {
              setUserSpeaking(false);
              break;
            }
            case "input-transcription-completed": {
              const prev = candidateDraftRef.current;
              if (prev && prev.itemId !== event.itemId) {
                flushCandidateDraft();
              }
              candidateDraftRef.current = {
                itemId: event.itemId,
                text: event.transcript,
              };
              setLiveCandidateText(event.transcript);
              break;
            }
            case "audio-delta":
            case "audio-chunk": {
              scheduleAudioChunk(event.delta, bootstrap.outputSampleRate);
              break;
            }
            case "audio-transcript-delta":
            case "text-delta": {
              flushCandidateDraft();
              interviewerDraftRef.current += event.delta;
              setLiveInterviewerText(interviewerDraftRef.current);
              break;
            }
            case "audio-transcript-done": {
              if (event.transcript?.trim()) {
                interviewerDraftRef.current = event.transcript;
              }
              flushInterviewerDraft();
              break;
            }
            case "text-done": {
              if (event.text?.trim()) {
                interviewerDraftRef.current = event.text;
              }
              flushInterviewerDraft();
              break;
            }
            case "response-done": {
              flushInterviewerDraft();
              break;
            }
            case "error": {
              const message = event.message || CONNECTION_ERROR_MESSAGE;
              setError(message);
              setStatus("error");
              flushCandidateDraft();
              flushInterviewerDraft();
              teardownMediaAndSocket();
              onFallbackRef.current?.(message);
              return;
            }
          }
        }
      };

      ws.onerror = () => {
        if (intentionalCloseRef.current) {
          return;
        }
        setError(CONNECTION_ERROR_MESSAGE);
        setStatus("error");
        flushCandidateDraft();
        flushInterviewerDraft();
        teardownMediaAndSocket();
        onFallbackRef.current?.(CONNECTION_ERROR_MESSAGE);
      };

      ws.onclose = () => {
        if (intentionalCloseRef.current) {
          return;
        }
        flushCandidateDraft();
        flushInterviewerDraft();
        teardownMediaAndSocket();
        setStatus((current) => (current === "error" ? "error" : "idle"));
      };
    },
    [
      flushCandidateDraft,
      flushInterviewerDraft,
      scheduleAudioChunk,
      sendClientEvent,
      stopPlayback,
      teardownMediaAndSocket,
    ],
  );

  const toggleMute = useCallback(() => {
    setMuted((current) => {
      const next = !current;
      mutedRef.current = next;
      if (next) {
        setAudioLevel(0);
      }
      return next;
    });
  }, []);

  const interrupt = useCallback(() => {
    stopPlayback();
    if (bootstrapRef.current?.provider === "openai") {
      sendClientEvent({ type: "response-cancel" });
    }
  }, [sendClientEvent, stopPlayback]);

  const sendScratchpad = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || status !== "connected") {
        return;
      }

      pendingScratchpadRef.current = trimmed;
      sendClientEvent({
        type: "conversation-item-create",
        item: {
          type: "text-message",
          role: "user",
          text: `<scratchpad>\n${trimmed}\n</scratchpad>`,
        },
      });
      if (bootstrapRef.current?.provider === "openai") {
        sendClientEvent({ type: "response-create" });
      }
    },
    [sendClientEvent, status],
  );

  return {
    status,
    error,
    provider,
    muted,
    aiSpeaking,
    aiAudioLevel,
    aiViseme,
    userSpeaking,
    audioLevel,
    liveInterviewerText,
    liveCandidateText,
    connect,
    disconnect,
    toggleMute,
    interrupt,
    sendScratchpad,
  };
}
