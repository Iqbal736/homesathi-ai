"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { transcribeWithBrowserWhisper } from "@/lib/browserWhisper";
import { LanguageCode } from "@/lib/types";

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [idx: number]: {
      isFinal: boolean;
      [alt: number]: { transcript: string };
    };
  };
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
}

export interface AudioPlayerState {
  visible: boolean;
  title: string;
  playing: boolean;
  currentTimeSec: number;
  durationSec: number;
  progress: number;
  currentChunk: number;
  totalChunks: number;
  rate: number;
}

interface UseVoiceOptions {
  language: LanguageCode;
  rate?: number;
  voiceEngine?: "auto" | "groq" | "browser";
  customApiKey?: string;
  onFinalTranscript?: (text: string) => void;
}

function detectScriptLanguage(
  text: string,
  fallback: LanguageCode
): LanguageCode {
  if (/[\u0900-\u097F]/.test(text)) {
    return fallback === "mr-IN" ? "mr-IN" : "hi-IN";
  }
  if (/[\u0980-\u09FF]/.test(text)) return "bn-IN";
  if (/[\u0B80-\u0BFF]/.test(text)) return "ta-IN";
  if (/[\u0C00-\u0C7F]/.test(text)) return "te-IN";
  if (/[\u0A80-\u0AFF]/.test(text)) return "gu-IN";
  if (/[\u0600-\u06FF]/.test(text)) return "ar-SA";
  return fallback;
}

function splitIntoTtsChunks(text: string, maxLen = 165): string[] {
  const sentences = text
    .replace(/\r?\n+/g, ". ")
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const s of sentences) {
    if (s.length <= maxLen) {
      chunks.push(s);
    } else {
      const words = s.split(/\s+/);
      let current = "";
      for (const w of words) {
        if ((current + " " + w).trim().length > maxLen) {
          if (current) chunks.push(current.trim());
          current = w;
        } else {
          current = (current + " " + w).trim();
        }
      }
      if (current) chunks.push(current.trim());
    }
  }
  return chunks.length > 0 ? chunks : [text.slice(0, maxLen)];
}

function estimateChunkSeconds(chunk: string): number {
  return Math.max(1.5, chunk.length / 13.5);
}

let globalActiveAudio: HTMLAudioElement | null = null;
let globalSpeakSession = 0;

function detachAndStopAudio(audio: HTMLAudioElement | null) {
  if (!audio) return;
  audio.onloadedmetadata = null;
  audio.ontimeupdate = null;
  audio.onplay = null;
  audio.onpause = null;
  audio.onended = null;
  audio.onerror = null;
  try {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  } catch {
    // ignore
  }
}

export function useVoiceAssistant({
  language,
  rate = 1,
  voiceEngine = "auto",
  customApiKey = "",
  onFinalTranscript,
}: UseVoiceOptions) {
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [sttMode, setSttMode] = useState<"webspeech" | "recorder" | "none">(
    "webspeech"
  );
  const [ttsSupported, setTtsSupported] = useState(false);
  const [serverHasGroq, setServerHasGroq] = useState(false);

  const [audioState, setAudioState] = useState<AudioPlayerState>({
    visible: false,
    title: "",
    playing: false,
    currentTimeSec: 0,
    durationSec: 0,
    progress: 0,
    currentChunk: 0,
    totalChunks: 0,
    rate,
  });

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const preferRecorderRef = useRef(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const speakSessionRef = useRef(0);
  const ttsChunksRef = useRef<string[]>([]);
  const chunkDurationsRef = useRef<number[]>([]);
  const currentChunkIdxRef = useRef(0);
  const targetLangRef = useRef<LanguageCode>(language);
  const onDoneRef = useRef<(() => void) | undefined>(undefined);
  const playbackRateRef = useRef(rate);
  playbackRateRef.current = rate;

  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  useEffect(() => {
    if (typeof window === "undefined") return;
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const hasWebSpeech = Boolean(
      win.SpeechRecognition || win.webkitSpeechRecognition
    );
    const hasRecorder = Boolean(
      typeof navigator !== "undefined" &&
        navigator.mediaDevices &&
        typeof MediaRecorder !== "undefined"
    );

    if (hasWebSpeech && !preferRecorderRef.current) {
      setSttMode("webspeech");
    } else if (hasRecorder) {
      setSttMode("recorder");
    } else {
      setSttMode("none");
    }

    const hasTts = "speechSynthesis" in window;
    setTtsSupported(hasTts);

    fetch("/api/transcribe")
      .then((r) => (r.ok ? r.json() : null))
      .then((info) => {
        if (info?.groqConfigured) {
          setServerHasGroq(true);
        }
      })
      .catch(() => {});

    if (hasTts) {
      window.speechSynthesis.getVoices();
      const handleVoicesChanged = () => {
        window.speechSynthesis.getVoices();
      };
      window.speechSynthesis.addEventListener?.(
        "voiceschanged",
        handleVoicesChanged
      );
      return () => {
        window.speechSynthesis.removeEventListener?.(
          "voiceschanged",
          handleVoicesChanged
        );
      };
    }
  }, []);

  const stopMediaStream = useCallback(() => {
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    mediaStreamRef.current = null;
  }, []);

  const startRecorderFallback = useCallback(async () => {
    if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") {
      if (typeof window !== "undefined" && !window.isSecureContext) {
        setVoiceError(
          "Phone microphone needs HTTPS (works automatically on Vercel). You can still tap any quick prompt below or type in Chat — speaker audio works!"
        );
      } else {
        setVoiceError(
          "Microphone recording is unavailable in this browser. Try Google Chrome, Edge, or Safari."
        );
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const mimeCandidates = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
        "audio/ogg;codecs=opus",
        "audio/ogg",
      ];
      const mimeType =
        mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      // Silence Auto-Stop (VAD) so mobile users don't have to remember to tap Stop
      let vadTimer: ReturnType<typeof setInterval> | null = null;
      let vadAudioCtx: AudioContext | null = null;
      const cleanupVad = () => {
        if (vadTimer) {
          clearInterval(vadTimer);
          vadTimer = null;
        }
        if (vadAudioCtx) {
          vadAudioCtx.close().catch(() => {});
          vadAudioCtx = null;
        }
      };

      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          vadAudioCtx = new AudioCtx();
          const source = vadAudioCtx.createMediaStreamSource(stream);
          const analyser = vadAudioCtx.createAnalyser();
          analyser.fftSize = 512;
          source.connect(analyser);
          const buf = new Uint8Array(analyser.frequencyBinCount);

          const startTs = Date.now();
          let heardSpeech = false;
          let lastLoudTs = Date.now();

          vadTimer = setInterval(() => {
            if (recorder.state !== "recording") {
              cleanupVad();
              return;
            }
            analyser.getByteTimeDomainData(buf);
            let sumSq = 0;
            for (let i = 0; i < buf.length; i++) {
              const norm = (buf[i] - 128) / 128;
              sumSq += norm * norm;
            }
            const rms = Math.sqrt(sumSq / buf.length);
            const now = Date.now();

            if (rms > 0.018) {
              heardSpeech = true;
              lastLoudTs = now;
            }

            const elapsed = now - startTs;
            const silenceDuration = now - lastLoudTs;

            // Auto-stop 1.5s after user finishes speaking (or max 18s safety cap)
            if (
              (heardSpeech && elapsed > 1200 && silenceDuration > 1500) ||
              elapsed > 18000
            ) {
              cleanupVad();
              try {
                recorder.stop();
              } catch {
                // ignore
              }
            }
          }, 120);
        }
      } catch {
        // If AudioContext unavailable, user still has manual Done button
      }

      recorder.onstop = async () => {
        cleanupVad();
        setIsListening(false);
        setInterimText("");
        stopMediaStream();

        const actualMime = recorder.mimeType || mimeType || "audio/webm";
        const ext = actualMime.includes("mp4")
          ? "mp4"
          : actualMime.includes("ogg")
          ? "ogg"
          : "webm";

        const blob = new Blob(audioChunksRef.current, { type: actualMime });
        if (blob.size < 600) {
          setVoiceError(
            "Recording was too short. Tap Mic and speak clearly."
          );
          return;
        }

        setIsTranscribing(true);
        setInterimText(
          voiceEngine === "groq" ||
            serverHasGroq ||
            customApiKey.startsWith("gsk_")
            ? "Understanding your voice..."
            : "Processing your voice..."
        );
        try {
          const form = new FormData();
          form.append("audio", blob, `voice.${ext}`);
          form.append("language", language);
          form.append(
            "preferredProvider",
            voiceEngine === "groq" ? "groq" : "auto"
          );
          if (customApiKey) {
            form.append("customApiKey", customApiKey);
          }

          const res = await fetch("/api/transcribe", {
            method: "POST",
            body: form,
          });
          const data = await res.json();
          if (res.ok && data.transcript) {
            setInterimText("");
            onFinalRef.current?.(data.transcript);
          } else if (
            res.status === 422 &&
            data.error === "NO_STT_KEY" &&
            voiceEngine !== "groq"
          ) {
            const localTranscript = await transcribeWithBrowserWhisper(
              blob,
              language,
              (status) => setInterimText(status)
            );
            setInterimText("");
            if (localTranscript) {
              onFinalRef.current?.(localTranscript);
            } else {
              setVoiceError(
                "Didn't catch any speech — tap Mic and try speaking closer."
              );
            }
          } else {
            setInterimText("");
            setVoiceError(
              data.message ||
                "Didn't understand clearly — tap Mic and speak close to the phone."
            );
          }
        } catch {
          setInterimText("");
          setVoiceError("Failed to transcribe voice audio.");
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setSttMode("recorder");
      setIsListening(true);
      setInterimText("Listening... speak now (auto-sends when you finish)");
    } catch (err) {
      stopMediaStream();
      const msg = err instanceof Error ? err.name : "";
      if (msg === "NotAllowedError" || msg === "PermissionDeniedError") {
        setVoiceError(
          "Microphone permission is blocked in this browser pane. Open http://localhost:3000 in Chrome or Edge and allow microphone access."
        );
      } else {
        setVoiceError(
          "No microphone detected or mic blocked by browser. Open http://localhost:3000 in Chrome/Edge to use voice."
        );
      }
      setIsListening(false);
    }
  }, [customApiKey, language, serverHasGroq, stopMediaStream, voiceEngine]);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    try {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    setIsListening(false);
  }, []);

  const stopSpeaking = useCallback(() => {
    globalSpeakSession += 1;
    speakSessionRef.current = globalSpeakSession;
    if (speakTimerRef.current) {
      clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    detachAndStopAudio(globalActiveAudio);
    globalActiveAudio = null;
    detachAndStopAudio(activeAudioRef.current);
    activeAudioRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setIsSpeaking(false);
    setAudioState((prev) => ({
      ...prev,
      visible: false,
      playing: false,
      currentTimeSec: 0,
      progress: 0,
    }));
  }, []);

  const updateProgressSnapshot = useCallback((chunkIdx: number, localSec: number) => {
    const durations = chunkDurationsRef.current;
    const total = durations.reduce((a, b) => a + b, 0) || 1;
    const before = durations
      .slice(0, chunkIdx)
      .reduce((a, b) => a + b, 0);
    const current = Math.min(total, before + localSec);
    setAudioState((prev) => ({
      ...prev,
      currentTimeSec: current,
      durationSec: total,
      progress: Math.min(1, Math.max(0, current / total)),
      currentChunk: chunkIdx + 1,
      totalChunks: durations.length,
    }));
  }, []);

  const playChunkAt = useCallback(
    (
      sessionId: number,
      idx: number,
      offsetSec = 0,
      autoPlay = true,
      fallbackBrowserFn?: () => void
    ) => {
      if (speakSessionRef.current !== sessionId || globalSpeakSession !== sessionId) return;
      const chunks = ttsChunksRef.current;
      if (idx >= chunks.length) {
        detachAndStopAudio(globalActiveAudio);
        globalActiveAudio = null;
        activeAudioRef.current = null;
        setIsSpeaking(false);
        setAudioState((prev) => ({
          ...prev,
          playing: false,
          currentTimeSec: prev.durationSec,
          progress: 1,
        }));
        onDoneRef.current?.();
        return;
      }

      detachAndStopAudio(globalActiveAudio);
      detachAndStopAudio(activeAudioRef.current);

      currentChunkIdxRef.current = idx;
      const url = `/api/tts?lang=${encodeURIComponent(
        targetLangRef.current
      )}&text=${encodeURIComponent(chunks[idx])}`;
      const audio = new Audio(url);
      audio.playbackRate = playbackRateRef.current;
      globalActiveAudio = audio;
      activeAudioRef.current = audio;

      let seekApplied = false;

      audio.onloadedmetadata = () => {
        if (speakSessionRef.current !== sessionId || globalSpeakSession !== sessionId) {
          detachAndStopAudio(audio);
          return;
        }
        if (audio.duration && Number.isFinite(audio.duration)) {
          chunkDurationsRef.current[idx] = audio.duration;
        }
        if (offsetSec > 0 && !seekApplied) {
          seekApplied = true;
          audio.currentTime = Math.min(
            offsetSec,
            Math.max(0, (audio.duration || 1) - 0.1)
          );
        }
        updateProgressSnapshot(idx, audio.currentTime || 0);
      };

      audio.ontimeupdate = () => {
        if (speakSessionRef.current !== sessionId || globalSpeakSession !== sessionId) {
          detachAndStopAudio(audio);
          return;
        }
        updateProgressSnapshot(idx, audio.currentTime || 0);
      };

      audio.onplay = () => {
        if (speakSessionRef.current !== sessionId || globalSpeakSession !== sessionId) {
          detachAndStopAudio(audio);
          return;
        }
        setIsSpeaking(true);
        setAudioState((prev) => ({ ...prev, visible: true, playing: true }));
      };

      audio.onpause = () => {
        if (speakSessionRef.current !== sessionId || globalSpeakSession !== sessionId) return;
        if (!audio.ended) {
          setIsSpeaking(false);
          setAudioState((prev) => ({ ...prev, playing: false }));
        }
      };

      audio.onended = () => {
        if (speakSessionRef.current !== sessionId || globalSpeakSession !== sessionId) return;
        playChunkAt(sessionId, idx + 1, 0, true);
      };

      audio.onerror = () => {
        if (speakSessionRef.current !== sessionId || globalSpeakSession !== sessionId) return;
        detachAndStopAudio(audio);
        globalActiveAudio = null;
        activeAudioRef.current = null;
        if (idx === 0 && fallbackBrowserFn) {
          fallbackBrowserFn();
        } else {
          setIsSpeaking(false);
          setAudioState((prev) => ({ ...prev, playing: false }));
        }
      };

      if (autoPlay) {
        audio.play().catch((err) => {
          if (
            speakSessionRef.current !== sessionId ||
            globalSpeakSession !== sessionId ||
            err?.name === "AbortError"
          ) {
            return;
          }
          detachAndStopAudio(audio);
          globalActiveAudio = null;
          activeAudioRef.current = null;
          if (idx === 0 && fallbackBrowserFn && err?.name !== "NotAllowedError") {
            fallbackBrowserFn();
          } else {
            setIsSpeaking(false);
            setAudioState((prev) => ({ ...prev, playing: false }));
          }
        });
      } else {
        updateProgressSnapshot(idx, offsetSec);
      }
    },
    [updateProgressSnapshot]
  );

  const startListening = useCallback(() => {
    if (typeof window === "undefined") return;
    setVoiceError(null);
    setInterimText("");
    stopSpeaking();

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    const shouldUseGroqRecorder =
      voiceEngine === "groq" ||
      (voiceEngine !== "browser" &&
        (serverHasGroq || customApiKey.trim().startsWith("gsk_")));

    if (!SpeechRec || preferRecorderRef.current || shouldUseGroqRecorder) {
      void startRecorderFallback();
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.lang = language;
      recognition.interimResults = true;
      recognition.continuous = false;

      let finalCollected = "";
      let switchedToFallback = false;

      recognition.onstart = () => setIsListening(true);

      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0]?.transcript ?? "";
          if (event.results[i].isFinal) {
            finalCollected += transcript + " ";
          } else {
            interim += transcript;
          }
        }
        setInterimText((finalCollected + interim).trim());
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (
          event.error === "network" ||
          event.error === "service-not-allowed"
        ) {
          preferRecorderRef.current = true;
          switchedToFallback = true;
          void startRecorderFallback();
          return;
        }
        if (event.error === "not-allowed") {
          setVoiceError(
            "Microphone access blocked here. Allow mic permission or open http://localhost:3000 in Google Chrome / Edge."
          );
        } else if (event.error === "no-speech") {
          setVoiceError(
            "Didn't catch any words — tap the mic and speak clearly."
          );
        } else if (event.error === "audio-capture") {
          setVoiceError("No working microphone found on this device.");
        } else if (event.error !== "aborted") {
          setVoiceError(
            `Voice input error (${event.error}). Try Chrome/Edge or type below.`
          );
        }
      };

      recognition.onend = () => {
        if (switchedToFallback) return;
        setIsListening(false);
        const trimmed = finalCollected.trim();
        if (trimmed) {
          setInterimText("");
          onFinalRef.current?.(trimmed);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      preferRecorderRef.current = true;
      void startRecorderFallback();
    }
  }, [
    customApiKey,
    language,
    serverHasGroq,
    startRecorderFallback,
    stopSpeaking,
    voiceEngine,
  ]);

  const speak = useCallback(
    (text: string, overrideLang?: LanguageCode, onDone?: () => void) => {
      if (typeof window === "undefined") return;
      const cleanText = text
        .replace(/\\r\\n/g, " ")
        .replace(/\\n/g, " ")
        .replace(/[*_`#]/g, "")
        .trim();
      if (!cleanText) return;

      stopSpeaking();
      const sessionId = ++globalSpeakSession;
      speakSessionRef.current = sessionId;
      const targetLang = detectScriptLanguage(
        cleanText,
        overrideLang || language
      );
      targetLangRef.current = targetLang;
      onDoneRef.current = onDone;

      const speakWithBrowserTts = () => {
        if (!("speechSynthesis" in window)) {
          setIsSpeaking(false);
          return;
        }
        window.speechSynthesis.cancel();
        window.speechSynthesis.resume?.();

        speakTimerRef.current = setTimeout(() => {
          if (speakSessionRef.current !== sessionId) return;
          const utterance = new SpeechSynthesisUtterance(cleanText);
          utteranceRef.current = utterance;
          utterance.lang = targetLang;
          utterance.rate = playbackRateRef.current;

          const voices = window.speechSynthesis.getVoices();
          const baseLang = targetLang.split("-")[0];
          const exactMatch = voices.find(
            (v) => v.lang.toLowerCase() === targetLang.toLowerCase()
          );
          const partialMatch = voices.find((v) =>
            v.lang.toLowerCase().startsWith(baseLang.toLowerCase())
          );
          if (exactMatch) utterance.voice = exactMatch;
          else if (partialMatch) utterance.voice = partialMatch;

          utterance.onstart = () => setIsSpeaking(true);
          utterance.onend = () => {
            utteranceRef.current = null;
            setIsSpeaking(false);
            onDone?.();
          };
          utterance.onerror = () => {
            utteranceRef.current = null;
            setIsSpeaking(false);
          };

          window.speechSynthesis.speak(utterance);
        }, 50);
      };

      const chunks = splitIntoTtsChunks(cleanText, 165);
      ttsChunksRef.current = chunks;
      chunkDurationsRef.current = chunks.map(estimateChunkSeconds);
      currentChunkIdxRef.current = 0;

      const totalEst = chunkDurationsRef.current.reduce((a, b) => a + b, 0);
      setAudioState({
        visible: true,
        title: cleanText.slice(0, 65) + (cleanText.length > 65 ? "..." : ""),
        playing: true,
        currentTimeSec: 0,
        durationSec: totalEst,
        progress: 0,
        currentChunk: 1,
        totalChunks: chunks.length,
        rate: playbackRateRef.current,
      });

      playChunkAt(sessionId, 0, 0, true, speakWithBrowserTts);
    },
    [language, playChunkAt, stopSpeaking]
  );

  const togglePlayPause = useCallback(() => {
    const audio = activeAudioRef.current;
    if (!audio) {
      // If finished at end (progress === 1), replay from start
      if (ttsChunksRef.current.length > 0) {
        const sessionId = ++globalSpeakSession;
        speakSessionRef.current = sessionId;
        playChunkAt(sessionId, 0, 0, true);
      }
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [playChunkAt]);

  const seekAudio = useCallback(
    (ratio: number) => {
      const clamped = Math.min(1, Math.max(0, ratio));
      const durations = chunkDurationsRef.current;
      if (durations.length === 0) return;

      const total = durations.reduce((a, b) => a + b, 0);
      const targetSec = clamped * total;

      let accum = 0;
      let targetIdx = 0;
      let localOffset = 0;
      for (let i = 0; i < durations.length; i++) {
        if (accum + durations[i] >= targetSec || i === durations.length - 1) {
          targetIdx = i;
          localOffset = Math.max(0, targetSec - accum);
          break;
        }
        accum += durations[i];
      }

      const wasPlaying =
        activeAudioRef.current ? !activeAudioRef.current.paused : true;

      if (
        activeAudioRef.current &&
        targetIdx === currentChunkIdxRef.current &&
        activeAudioRef.current.readyState >= 1
      ) {
        activeAudioRef.current.currentTime = Math.min(
          localOffset,
          Math.max(0, (activeAudioRef.current.duration || durations[targetIdx]) - 0.1)
        );
        updateProgressSnapshot(targetIdx, activeAudioRef.current.currentTime);
        return;
      }

      const sessionId = ++globalSpeakSession;
      speakSessionRef.current = sessionId;
      playChunkAt(sessionId, targetIdx, localOffset, wasPlaying);
    },
    [playChunkAt, updateProgressSnapshot]
  );

  const skipAudioSeconds = useCallback(
    (deltaSec: number) => {
      const durations = chunkDurationsRef.current;
      const total = durations.reduce((a, b) => a + b, 0);
      if (total <= 0) return;
      const nextSec = Math.min(
        total,
        Math.max(0, audioState.currentTimeSec + deltaSec)
      );
      seekAudio(nextSec / total);
    },
    [audioState.currentTimeSec, seekAudio]
  );

  const cyclePlaybackRate = useCallback(() => {
    const next =
      playbackRateRef.current === 1
        ? 1.25
        : playbackRateRef.current === 1.25
        ? 0.85
        : 1;
    playbackRateRef.current = next;
    if (activeAudioRef.current) {
      activeAudioRef.current.playbackRate = next;
    }
    setAudioState((prev) => ({ ...prev, rate: next }));
  }, []);

  useEffect(() => {
    return () => {
      if (speakTimerRef.current) clearTimeout(speakTimerRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        if (
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== "inactive"
        ) {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      stopMediaStream();
      if (activeAudioRef.current) {
        try {
          activeAudioRef.current.pause();
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [stopMediaStream]);

  return {
    isListening,
    isTranscribing,
    isSpeaking,
    audioState,
    interimText,
    voiceError,
    sttMode,
    ttsSupported,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
    togglePlayPause,
    seekAudio,
    skipAudioSeconds,
    cyclePlaybackRate,
    clearVoiceError: () => setVoiceError(null),
  };
}
