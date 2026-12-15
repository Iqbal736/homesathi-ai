"use client";

import { LanguageCode } from "./types";

const WHISPER_LANG_MAP: Record<LanguageCode, string> = {
  "en-IN": "english",
  "hi-IN": "hindi",
  "bn-IN": "bengali",
  "ta-IN": "tamil",
  "te-IN": "telugu",
  "mr-IN": "marathi",
  "gu-IN": "gujarati",
  "es-ES": "spanish",
  "ar-SA": "arabic",
  "fr-FR": "french",
};

type AsrPipeline = (
  audio: Float32Array,
  options?: { language?: string; task?: string }
) => Promise<{ text?: string }>;

let cachedPipeline: AsrPipeline | null = null;
let loadingPromise: Promise<AsrPipeline> | null = null;

async function blobToFloat32Audio16k(blob: Blob): Promise<Float32Array> {
  const arrayBuffer = await blob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const audioCtx = new AudioCtx();
  try {
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);
    const targetSampleRate = 16000;
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetSampleRate));
    const offline = new OfflineAudioContext(1, frameCount, targetSampleRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    return rendered.getChannelData(0);
  } finally {
    await audioCtx.close().catch(() => {});
  }
}

export async function transcribeWithBrowserWhisper(
  blob: Blob,
  language: LanguageCode,
  onProgress?: (status: string) => void
): Promise<string> {
  if (!cachedPipeline) {
    if (!loadingPromise) {
      loadingPromise = (async () => {
        onProgress?.("Loading free built-in voice engine (first time only)...");
        const cdnUrl =
          "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0";
        const transformers = await import(
          /* webpackIgnore: true */ cdnUrl
        );
        if (transformers.env) {
          transformers.env.allowLocalModels = false;
        }
        const asr = await transformers.pipeline(
          "automatic-speech-recognition",
          "Xenova/whisper-tiny",
          {
            progress_callback: (info: { status?: string; progress?: number }) => {
              if (info.status === "progress" && typeof info.progress === "number") {
                onProgress?.(
                  `Loading free voice model (${Math.round(info.progress)}%)...`
                );
              }
            },
          }
        );
        cachedPipeline = asr as AsrPipeline;
        return cachedPipeline;
      })();
    }
    try {
      await loadingPromise;
    } catch (err) {
      loadingPromise = null;
      throw err;
    }
  }

  onProgress?.("Converting & recognizing your voice...");
  const audioData = await blobToFloat32Audio16k(blob);
  const whisperLang = WHISPER_LANG_MAP[language] || "english";
  const result = await cachedPipeline!(audioData, {
    language: whisperLang,
    task: "transcribe",
  });

  return (result?.text || "").trim();
}
