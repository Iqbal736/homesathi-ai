"use client";

import {
  BookOpenText,
  ChefHat,
  Clock,
  ExternalLink,
  Globe,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Search,
  ShoppingBasket,
  Timer,
  Users,
  Volume2,
  VolumeX,
  Youtube,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { getLanguageOption } from "@/lib/languages";
import {
  GroceryCategory,
  LanguageCode,
  RecipeData,
  RecipeSearchResponse,
} from "@/lib/types";

interface YTPlayerLike {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  cueVideoById: (videoId: string) => void;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, number | string>;
        }
      ) => YTPlayerLike;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface VideoRecipeStudioProps {
  language: LanguageCode;
  customApiKey?: string;
  spokenSearchTrigger?: { text: string; nonce: number } | null;
  savedResult?: RecipeSearchResponse | null;
  onResultLoaded?: (res: RecipeSearchResponse) => void;
  onTriggerConsumed?: (nonce: number) => void;
  isListening: boolean;
  isSpeaking: boolean;
  onStartVoiceSearch: () => void;
  onStopVoiceSearch: () => void;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onStopSpeaking: () => void;
  onStartTimer: (label: string, minutes: number) => void;
  onAddGroceries: (
    items: { name: string; quantity: string; category: GroceryCategory }[]
  ) => void;
  onLoadIntoCookMode: (recipe: RecipeData) => void;
}

function formatTimestamp(sec?: number): string {
  if (sec === undefined || Number.isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VideoRecipeStudio({
  language,
  customApiKey = "",
  spokenSearchTrigger,
  savedResult = null,
  onResultLoaded,
  onTriggerConsumed,
  isListening,
  isSpeaking,
  onStartVoiceSearch,
  onStopVoiceSearch,
  onSpeakText,
  onStopSpeaking,
  onStartTimer,
  onAddGroceries,
  onLoadIntoCookMode,
}: VideoRecipeStudioProps) {
  const [query, setQuery] = useState(
    savedResult?.query || savedResult?.title || "Paneer Butter Masala"
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<RecipeSearchResponse | null>(savedResult);
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const handledTriggerNonceRef = useRef<number | null>(null);

  const playerHostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerLike | null>(null);

  const langMeta = getLanguageOption(language);

  const runSearch = useCallback(
    async (searchText: string, overrideVideoId?: string) => {
      const q = searchText.trim();
      if (!q) return;
      setLoading(true);
      setErrorMsg(null);
      setActiveStepIdx(0);

      try {
        const res = await fetch("/api/recipe-search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            query: q,
            language,
            videoId: overrideVideoId,
            customApiKey,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.error || "Could not fetch recipe.");
          return;
        }
        const typedData = data as RecipeSearchResponse;
        setResult(typedData);
        onResultLoaded?.(typedData);
      } catch {
        setErrorMsg("Network error searching recipes. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [customApiKey, language, onResultLoaded]
  );

  useEffect(() => {
    if (
      spokenSearchTrigger?.text &&
      spokenSearchTrigger.nonce !== handledTriggerNonceRef.current
    ) {
      handledTriggerNonceRef.current = spokenSearchTrigger.nonce;
      setQuery(spokenSearchTrigger.text);
      onTriggerConsumed?.(spokenSearchTrigger.nonce);
      void runSearch(spokenSearchTrigger.text);
    }
  }, [onTriggerConsumed, runSearch, spokenSearchTrigger]);

  // Mount YouTube player (normal sound ON so user can watch comfortably)
  useEffect(() => {
    const videoId = result?.activeVideoId;
    if (!videoId || !playerHostRef.current) return;

    let cancelled = false;

    const mountPlayer = () => {
      if (cancelled || !playerHostRef.current || !window.YT?.Player) return;

      if (playerRef.current) {
        try {
          playerRef.current.cueVideoById(videoId);
          return;
        } catch {
          playerRef.current.destroy();
          playerRef.current = null;
        }
      }

      playerHostRef.current.innerHTML = "";
      const targetDiv = document.createElement("div");
      playerHostRef.current.appendChild(targetDiv);

      playerRef.current = new window.YT.Player(targetDiv, {
        videoId,
        playerVars: {
          autoplay: 0,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
        },
      });
    };

    if (window.YT?.Player) {
      mountPlayer();
    } else {
      const existingScript = document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existingScript) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        mountPlayer();
      };
    }

    return () => {
      cancelled = true;
    };
  }, [result?.activeVideoId]);

  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy();
        playerRef.current = null;
      } catch {
        // ignore
      }
    };
  }, []);

  const handleSelectStep = (idx: number, alsoSpeak = false) => {
    if (!result) return;
    setActiveStepIdx(idx);
    const step = result.steps[idx];
    if (alsoSpeak && step) {
      onSpeakText(`Step ${idx + 1}. ${step.instruction}`, language);
    }
  };

  const handlePlayVideoAtStep = (idx: number) => {
    if (!result) return;
    setActiveStepIdx(idx);
    const step = result.steps[idx];
    if (playerRef.current && step?.startSeconds !== undefined) {
      try {
        playerRef.current.seekTo(step.startSeconds, true);
        playerRef.current.playVideo();
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Search Any Food Recipe */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-3">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-terracotta-50 text-terracotta-700 text-[11px] font-bold">
            <BookOpenText className="w-3.5 h-3.5" /> Any Food Recipe & Dish Summary
          </span>
          <h2 className="font-display text-xl font-bold text-[#26201B] mt-1.5">
            Ask for Any Dish — Get a Clear Food Summary, Steps & Video
          </h2>
          <p className="text-xs text-[#6E6054]">
            Type or speak any food name to get a quick dish summary, ingredients,
            step-by-step instructions, and matching YouTube & website guides in{" "}
            <span className="font-bold text-terracotta-600">{langMeta.nativeName}</span>.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runSearch(query);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <div className="flex-1 flex items-center gap-2 bg-cream-50 border border-[#E2D2BD] rounded-2xl px-3">
            <Search className="w-4 h-4 text-[#7A6B5D] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask for any food (e.g., Paneer Butter Masala, Pav Bhaji, Pasta, Rajma Chawal)..."
              className="flex-1 min-w-0 bg-transparent py-3 text-base sm:text-sm focus:outline-none"
            />
            <button
              type="button"
              onClick={isListening ? onStopVoiceSearch : onStartVoiceSearch}
              className={`p-2 rounded-xl transition ${
                isListening
                  ? "bg-terracotta-600 text-white animate-pulse"
                  : "text-terracotta-600 hover:bg-terracotta-50"
              }`}
              title="Speak dish name"
            >
              {isListening ? (
                <MicOff className="w-4 h-4" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Finding Recipe...
              </>
            ) : (
              <>
                <Search className="w-4 h-4" /> Get Food Summary
              </>
            )}
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {[
            "Paneer Butter Masala",
            "Aloo Paratha",
            "Veg Biryani",
            "Masala Dosa",
            "Pav Bhaji",
            "Chocolate Mug Cake",
          ].map((dish) => (
            <button
              key={dish}
              onClick={() => {
                setQuery(dish);
                void runSearch(dish);
              }}
              className="text-xs px-3 py-1.5 rounded-full bg-cream-100 hover:bg-terracotta-50 border border-[#E6D7C3] hover:border-terracotta-400 text-[#3F352D] font-medium transition"
            >
              {dish}
            </button>
          ))}
        </div>

        {errorMsg && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {errorMsg}
          </p>
        )}
      </div>

      {result && (
        <div className="space-y-5">
          {/* Prominent Food Summary Card */}
          <div className="bg-gradient-to-br from-cream-100 to-[#FDF3E4] rounded-3xl border border-[#E8D5B9] p-5 md:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-terracotta-700">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#E8D5B9]">
                    <Clock className="w-3 h-3" /> {result.prepTime}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#E8D5B9]">
                    <Users className="w-3 h-3" /> {result.servings} servings
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#E8D5B9]">
                    Source: {result.sourceName}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-bold text-[#26201B]">
                  {result.title}
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() =>
                    isSpeaking
                      ? onStopSpeaking()
                      : onSpeakText(`${result.title}. ${result.summary}`, language)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shadow-sm transition"
                >
                  {isSpeaking ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" /> Stop Audio
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" /> Listen to Summary
                    </>
                  )}
                </button>

                <button
                  onClick={() =>
                    onLoadIntoCookMode({
                      id: `web-${Date.now()}`,
                      title: result.title,
                      summary: result.summary,
                      prepTime: result.prepTime,
                      servings: result.servings,
                      tags: ["Web & YouTube"],
                      ingredients:
                        result.ingredients.length > 0
                          ? result.ingredients
                          : [
                              {
                                item: `${result.title} ingredients`,
                                qty: 1,
                                unit: "set",
                                category: "Pantry & Spices",
                              },
                            ],
                      steps: result.steps,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-cream-50 text-[#26201B] border border-[#E2D2BD] text-xs font-bold transition"
                >
                  <ChefHat className="w-3.5 h-3.5 text-terracotta-600" /> Open Step Cook Mode
                </button>
              </div>
            </div>

            <p className="text-sm md:text-base text-[#2E2620] leading-relaxed bg-white/80 rounded-2xl p-4 border border-[#EDE0CE]">
              {result.summary}
            </p>

            {result.tips && result.tips.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {result.tips.map((tip, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 text-xs text-[#4A3E35] bg-white/75 border border-[#EDE0CE] rounded-xl px-3 py-2"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-saffron-500 shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2-Column Layout: Steps & Ingredients (Left) + Video & Websites (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left 6 cols: Ingredients & Summary Steps */}
            <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-4">
              {result.ingredients.length > 0 && (
                <div className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#3F352D]">
                      Ingredients ({result.ingredients.length})
                    </span>
                    <button
                      onClick={() =>
                        onAddGroceries(
                          result.ingredients.map((ing) => ({
                            name: ing.item,
                            quantity: `${ing.qty} ${ing.unit}`.trim() || "1",
                            category: ing.category,
                          }))
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-sage-700 hover:underline"
                    >
                      <ShoppingBasket className="w-3.5 h-3.5" /> Add All to Grocery
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                    {result.ingredients.map((ing, i) => (
                      <span
                        key={i}
                        className="text-[11px] px-2.5 py-1 rounded-lg bg-white border border-[#E8DAC6] text-[#3F352D]"
                      >
                        {ing.qty && ing.unit
                          ? `${ing.qty} ${ing.unit} ${ing.item}`
                          : ing.item}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta-600">
                  Step-by-Step Cooking Instructions
                </p>
                {result.steps.map((step, i) => {
                  const active = i === activeStepIdx;
                  return (
                    <div
                      key={i}
                      className={`rounded-2xl border p-3 transition space-y-2 ${
                        active
                          ? "bg-terracotta-50 border-terracotta-500 shadow-sm"
                          : "bg-cream-50/70 border-[#EDE0CE]"
                      }`}
                    >
                      <button
                        onClick={() => handleSelectStep(i, false)}
                        className="w-full text-left flex items-start gap-2.5"
                      >
                        <span
                          className={`shrink-0 px-2 py-0.5 rounded-lg text-[11px] font-bold tabular-nums ${
                            active
                              ? "bg-terracotta-600 text-white"
                              : "bg-white border border-[#E2D2BD] text-[#5C4E43]"
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="text-xs leading-relaxed text-[#26201B] font-medium">
                          {step.instruction}
                        </span>
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-2 pl-9">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleSelectStep(i, true)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-terracotta-600 hover:text-terracotta-700"
                          >
                            <Volume2 className="w-3 h-3" /> Read Step
                          </button>
                          {result.activeVideoId && step.startSeconds !== undefined && (
                            <button
                              onClick={() => handlePlayVideoAtStep(i)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5C4E43] hover:text-red-600"
                            >
                              <Youtube className="w-3 h-3 text-red-600" /> Watch {formatTimestamp(step.startSeconds)}
                            </button>
                          )}
                        </div>
                        {step.timerMinutes && (
                          <button
                            onClick={() =>
                              onStartTimer(
                                step.timerLabel || `Step ${i + 1}`,
                                step.timerMinutes!
                              )
                            }
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-sage-700 hover:underline"
                          >
                            <Timer className="w-3 h-3" /> {step.timerMinutes}m Timer
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right 6 cols: YouTube Tutorial + Recipe Websites */}
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white rounded-3xl border border-[#E8DAC6] p-4 shadow-sm space-y-3">
                <p className="text-xs font-bold text-[#26201B] flex items-center gap-1.5">
                  <Youtube className="w-4 h-4 text-red-600" /> Video Guide
                </p>

                {result.activeVideoId ? (
                  <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black">
                    <div
                      ref={playerHostRef}
                      className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full"
                    />
                  </div>
                ) : (
                  <div className="aspect-video w-full rounded-2xl bg-cream-100 flex items-center justify-center text-sm text-[#6E6054]">
                    Follow the written recipe summary on the left!
                  </div>
                )}

                {result.videos.length > 1 && (
                  <div className="pt-2 border-t border-[#F0E5D5]">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B5D] mb-2">
                      Switch Cooking Video
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {result.videos.map((v) => {
                        const active = v.videoId === result.activeVideoId;
                        return (
                          <button
                            key={v.videoId}
                            onClick={() => void runSearch(result.query, v.videoId)}
                            className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition ${
                              active
                                ? "bg-terracotta-50 border-terracotta-500"
                                : "bg-cream-50 border-[#EDE0CE] hover:border-terracotta-300"
                            }`}
                          >
                            <img
                              src={v.thumbnail}
                              alt={v.title}
                              className="w-16 h-11 object-cover rounded-lg shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[#26201B] line-clamp-2">
                                {v.title}
                              </p>
                              <p className="text-[10px] text-[#7A6B5D] truncate">
                                {v.channel} {v.duration ? `• ${v.duration}` : ""}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {result.webSources.length > 0 && (
                <div className="bg-white rounded-3xl border border-[#E8DAC6] p-4 shadow-sm space-y-2">
                  <p className="text-xs font-bold text-[#26201B] flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-sage-600" /> Recipe Websites Found
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.webSources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cream-50 hover:bg-sage-50 border border-[#E6D7C3] text-xs font-semibold text-[#3F352D]"
                      >
                        <span>
                          {src.siteName}: {src.title}
                        </span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
