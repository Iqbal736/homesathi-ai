"use client";

import { Activity, Key, Save, Volume2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { HEALTH_FILTER_OPTIONS } from "@/lib/defaultData";
import { SUPPORTED_LANGUAGES } from "@/lib/languages";
import { AppSettings, HealthFilterTag, LanguageCode } from "@/lib/types";

interface HealthSnapshot {
  workerPort?: string;
  loadBalancer?: {
    strategy: string;
    totalDispatched: number;
    healthyCount: number;
    totalEndpoints: number;
  };
}

interface ClusterSnapshot {
  loadBalancer?: string;
  totalProxied?: number;
  workers?: {
    worker: string;
    port: number;
    healthy: boolean;
    requestsServed: number;
  }[];
}

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  settings,
  onSave,
  onClose,
}: SettingsModalProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [health, setHealth] = useState<HealthSnapshot | null>(null);
  const [cluster, setCluster] = useState<ClusterSnapshot | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      fetch("/api/health")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setHealth(d))
        .catch(() => {});
      fetch("/lb-status")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setCluster(d))
        .catch(() => setCluster(null));
    }
  }, [open, settings]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg rounded-3xl border border-[#E8DAC6] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-cream-100 border-b border-[#EDE0CE] flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-[#26201B]">
            HomeSathi Preferences & AI Setup
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-black/5 text-[#5D4F44]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5C4E43] mb-1">
                Your Name
              </label>
              <input
                type="text"
                value={draft.userName}
                onChange={(e) =>
                  setDraft({ ...draft, userName: e.target.value })
                }
                placeholder="e.g., Priya"
                className="w-full bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C4E43] mb-1">
                Kids&apos; Ages
              </label>
              <input
                type="text"
                value={draft.kidsAges}
                onChange={(e) =>
                  setDraft({ ...draft, kidsAges: e.target.value })
                }
                placeholder="e.g., 5 and 9"
                className="w-full bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5C4E43] mb-1">
                Preferred Voice & Chat Language
              </label>
              <select
                value={draft.language}
                onChange={(e) =>
                  setDraft({ ...draft, language: e.target.value as LanguageCode })
                }
                className="w-full bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2 text-sm"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C4E43] mb-1">
                Family Diet Preference
              </label>
              <select
                value={draft.dietPreference}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dietPreference: e.target.value as AppSettings["dietPreference"],
                  })
                }
                className="w-full bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2 text-sm"
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Eggetarian">Eggetarian</option>
                <option value="Everything">Everything (Veg & Non-Veg)</option>
                <option value="Vegan">Vegan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#5C4E43] mb-1">
                Currency Symbol
              </label>
              <select
                value={draft.currencySymbol}
                onChange={(e) =>
                  setDraft({ ...draft, currencySymbol: e.target.value })
                }
                className="w-full bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2 text-sm"
              >
                <option value="₹">₹ (INR)</option>
                <option value="$">$ (USD)</option>
                <option value="€">€ (EUR)</option>
                <option value="£">£ (GBP)</option>
                <option value="د.إ">د.إ (AED)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#5C4E43] mb-1 flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5" /> Voice Speed ({draft.voiceRate}x)
              </label>
              <input
                type="range"
                min="0.75"
                max="1.25"
                step="0.05"
                value={draft.voiceRate}
                onChange={(e) =>
                  setDraft({ ...draft, voiceRate: Number(e.target.value) })
                }
                className="w-full accent-terracotta-500 mt-2"
              />
            </div>
          </div>

            <label className="flex items-center justify-between bg-cream-50 border border-[#EDE0CE] rounded-2xl p-3 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-[#26201B]">
                Auto-Speak AI Replies
              </p>
              <p className="text-[11px] text-[#6E6054]">
                Automatically read answers aloud in your selected language
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.autoSpeakReplies}
              onChange={(e) =>
                setDraft({ ...draft, autoSpeakReplies: e.target.checked })
              }
              className="w-4 h-4 accent-terracotta-500"
            />
          </label>

          {/* Family Dietary & Health Filters */}
          <div className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-3 space-y-2">
            <p className="text-xs font-bold text-[#26201B]">
              Family Health &amp; Dietary Filters
            </p>
            <div className="flex flex-wrap gap-1.5">
              {HEALTH_FILTER_OPTIONS.map((tag: HealthFilterTag) => {
                const current = draft.healthFilters || [];
                const active = current.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        healthFilters: active
                          ? current.filter((t) => t !== tag)
                          : [...current, tag],
                      })
                    }
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                      active
                        ? "bg-sage-600 text-white border-sage-600"
                        : "bg-white text-[#4A3E35] border-[#E2D2BD]"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Voice & AI Key Setup (Groq Whisper + Llama / Gemini / OpenAI) */}
          <div className="bg-sage-50/70 border border-sage-200 rounded-2xl p-3.5 space-y-2.5">
            <p className="text-xs font-bold text-sage-700 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5" /> Voice Engine & API Key (Groq Whisper / Gemini)
            </p>
            <div>
              <label className="block text-[11px] font-bold text-[#5C4E43] mb-1">
                Voice Recognition Engine
              </label>
              <select
                value={draft.voiceEngine || "auto"}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    voiceEngine: e.target.value as AppSettings["voiceEngine"],
                  })
                }
                className="w-full bg-white border border-sage-200 rounded-xl px-3 py-2 text-xs font-semibold"
              >
                <option value="auto">
                  Auto (Uses Groq Whisper if key set, else Browser)
                </option>
                <option value="groq">
                  Groq Whisper API (whisper-large-v3-turbo — Fastest Multilingual)
                </option>
                <option value="browser">
                  Browser Built-in Only
                </option>
              </select>
            </div>
            <p className="text-[11px] text-[#5D4F44]">
              Paste your Groq key (<code className="font-mono">gsk_...</code>) for
              instant multilingual Groq Whisper voice + Groq AI chat. Stored only in
              your browser (or set <code className="font-mono">GROQ_API_KEY</code> in{" "}
              <code className="font-mono">.env.local</code> / Vercel).
            </p>
            <input
              type="password"
              value={draft.customApiKey}
              onChange={(e) =>
                setDraft({ ...draft, customApiKey: e.target.value })
              }
              placeholder="Paste Groq (gsk_...) or Gemini (AIza...) key"
              className="w-full bg-white border border-sage-200 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          {/* Load Balancer & Cluster Status */}
          <div className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-3.5 space-y-2">
            <p className="text-xs font-bold text-[#26201B] flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-terracotta-600" /> Load Balancer
              Status
            </p>
            {cluster?.workers ? (
              <div className="space-y-1.5 text-[11px] text-[#4A3E35]">
                <p className="font-semibold">
                  HTTP Cluster: {cluster.workers.length} Workers •{" "}
                  {cluster.totalProxied} requests balanced
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {cluster.workers.map((w) => (
                    <span
                      key={w.port}
                      className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                        w.healthy
                          ? "bg-sage-50 border-sage-200 text-sage-700"
                          : "bg-red-50 border-red-200 text-red-700"
                      }`}
                    >
                      {w.worker} :{w.port} ({w.requestsServed} req)
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-[#6E6054]">
                Active Worker Port: {health?.workerPort || "3000"}
              </p>
            )}
            {health?.loadBalancer && (
              <p className="text-[11px] text-[#5D4F44]">
                AI Pool ({health.loadBalancer.strategy}):{" "}
                <span className="font-bold text-sage-700">
                  {health.loadBalancer.healthyCount}/
                  {health.loadBalancer.totalEndpoints} endpoints healthy
                </span>{" "}
                • {health.loadBalancer.totalDispatched} AI calls routed
              </p>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-cream-50 border-t border-[#EDE0CE] flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#5C4E43] hover:bg-cream-200"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold"
          >
            <Save className="w-3.5 h-3.5" /> Save Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
