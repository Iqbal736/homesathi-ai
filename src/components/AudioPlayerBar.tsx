"use client";

import {
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  X,
} from "lucide-react";
import { AudioPlayerState } from "@/hooks/useVoiceAssistant";

interface AudioPlayerBarProps {
  state: AudioPlayerState;
  onTogglePlayPause: () => void;
  onSeek: (ratio: number) => void;
  onSkip: (deltaSeconds: number) => void;
  onCycleSpeed: () => void;
  onClose: () => void;
}

function fmtTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function AudioPlayerBar({
  state,
  onTogglePlayPause,
  onSeek,
  onSkip,
  onCycleSpeed,
  onClose,
}: AudioPlayerBarProps) {
  if (!state.visible) return null;

  const sliderVal = Math.round(state.progress * 1000);

  return (
    <div className="fixed bottom-[4.75rem] md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] max-w-2xl">
      <div className="bg-[#26201B]/95 text-white backdrop-blur-md border border-white/15 rounded-2xl shadow-2xl px-3 sm:px-4 py-2.5 sm:py-3 space-y-2">
        {/* Top row: Icon + Snippet + Speed + Close */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="p-1.5 rounded-lg bg-terracotta-500 text-white shrink-0">
              <Volume2 className="w-3.5 h-3.5" />
            </span>
            <p className="text-xs font-medium text-cream-100 truncate">
              {state.title}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {state.totalChunks > 1 && (
              <span className="text-[10px] text-white/60 font-semibold hidden sm:inline">
                Part {state.currentChunk}/{state.totalChunks}
              </span>
            )}
            <button
              onClick={onCycleSpeed}
              className="px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-bold tabular-nums transition"
              title="Change playback speed"
            >
              {state.rate}x
            </button>
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/15 text-white/75 hover:text-white transition"
              aria-label="Close audio player"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Bottom row: Controls + YouTube-style Seek Slider + Timestamps */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onSkip(-5)}
            className="p-1.5 rounded-lg hover:bg-white/15 text-white/85 transition shrink-0"
            title="Rewind 5 seconds"
            aria-label="Rewind 5 seconds"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={onTogglePlayPause}
            className="w-8 h-8 rounded-full bg-terracotta-500 hover:bg-terracotta-600 text-white flex items-center justify-center shadow-sm transition shrink-0"
            aria-label={state.playing ? "Pause audio" : "Play audio"}
          >
            {state.playing ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4 ml-0.5" />
            )}
          </button>

          <button
            onClick={() => onSkip(5)}
            className="p-1.5 rounded-lg hover:bg-white/15 text-white/85 transition shrink-0"
            title="Forward 5 seconds"
            aria-label="Forward 5 seconds"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          <span className="text-[11px] font-mono tabular-nums text-white/80 shrink-0 w-9 text-right">
            {fmtTime(state.currentTimeSec)}
          </span>

          <input
            type="range"
            min={0}
            max={1000}
            value={sliderVal}
            onChange={(e) => onSeek(Number(e.target.value) / 1000)}
            aria-label="Seek audio position"
            className="flex-1 h-2 rounded-full appearance-none cursor-pointer accent-terracotta-500 bg-white/25"
          />

          <span className="text-[11px] font-mono tabular-nums text-white/70 shrink-0 w-9">
            {fmtTime(state.durationSec)}
          </span>
        </div>
      </div>
    </div>
  );
}
