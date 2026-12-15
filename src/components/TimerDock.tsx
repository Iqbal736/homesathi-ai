"use client";

import { BellRing, Pause, Play, RotateCcw, Timer, X } from "lucide-react";
import { KitchenTimer } from "@/lib/types";

interface TimerDockProps {
  timers: KitchenTimer[];
  onToggle: (id: string) => void;
  onReset: (id: string) => void;
  onRemove: (id: string) => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TimerDock({ timers, onToggle, onReset, onRemove }: TimerDockProps) {
  if (timers.length === 0) return null;

  return (
    <div className="fixed bottom-36 md:bottom-24 right-4 z-40 flex flex-col gap-2 max-w-xs w-full pointer-events-none">
      {timers.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto rounded-2xl border px-3.5 py-2.5 shadow-lg backdrop-blur-md transition-all flex items-center justify-between gap-3 ${
            t.finished
              ? "bg-terracotta-600 text-white border-terracotta-700 animate-bounce"
              : "bg-white/95 text-[#26201B] border-[#E8DAC6]"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`p-2 rounded-xl ${
                t.finished ? "bg-white/20" : "bg-terracotta-50 text-terracotta-600"
              }`}
            >
              {t.finished ? <BellRing className="w-4 h-4" /> : <Timer className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate">{t.label}</p>
              <p className="text-base font-bold tabular-nums leading-tight">
                {t.finished ? "Time's up!" : formatSeconds(t.remainingSeconds)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!t.finished && (
              <button
                onClick={() => onToggle(t.id)}
                title={t.running ? "Pause" : "Resume"}
                className="p-1.5 rounded-lg hover:bg-black/5 transition"
              >
                {t.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
            )}
            <button
              onClick={() => onReset(t.id)}
              title="Reset"
              className={`p-1.5 rounded-lg transition ${
                t.finished ? "hover:bg-white/20" : "hover:bg-black/5"
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => onRemove(t.id)}
              title="Dismiss"
              className={`p-1.5 rounded-lg transition ${
                t.finished ? "hover:bg-white/20" : "hover:bg-black/5"
              }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
