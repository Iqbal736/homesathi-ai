"use client";

import {
  BookOpen,
  CalendarCheck2,
  Camera,
  ChefHat,
  Lightbulb,
  MessageCircleHeart,
  Mic,
  ShoppingBasket,
  Sparkles,
  Star,
  Sun,
  Timer,
  Volume2,
} from "lucide-react";
import { getLanguageOption } from "@/lib/languages";
import {
  AssistantModule,
  GroceryItem,
  LanguageCode,
  RoutineItem,
} from "@/lib/types";

interface HomeDashboardProps {
  userName: string;
  language: LanguageCode;
  routines: RoutineItem[];
  groceries: GroceryItem[];
  kidsStars: number;
  dueStaplesCount: number;
  onNavigate: (tab: AssistantModule) => void;
  onOpenVoice: () => void;
  onStartQuickTimer: (label: string, minutes: number) => void;
  onQuickChat: (prompt: string) => void;
  onSpeakBriefing: () => void;
}

export function HomeDashboard({
  userName,
  language,
  routines,
  groceries,
  kidsStars,
  dueStaplesCount,
  onNavigate,
  onOpenVoice,
  onStartQuickTimer,
  onQuickChat,
  onSpeakBriefing,
}: HomeDashboardProps) {
  const langMeta = getLanguageOption(language);
  const doneCount = routines.filter((r) => r.done).length;
  const pendingTasks = routines.filter((r) => !r.done);
  const nextTask = pendingTasks[0];
  const pendingGroceriesList = groceries.filter((g) => !g.checked);
  const pendingGroceries = pendingGroceriesList.length;

  return (
    <div className="space-y-6" dir={langMeta.rtl ? "rtl" : "ltr"}>
      {/* Warm Welcome & Multilingual Voice Hero */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-terracotta-500 via-[#D6633B] to-[#BC4A25] text-white p-6 md:p-8 shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5" /> Your Daily Homemaker Companion •{" "}
              {langMeta.nativeName}
            </span>
            <h1 className="font-display text-2xl md:text-3xl font-bold leading-snug">
              {userName ? `Welcome back, ${userName}!` : langMeta.greeting}
            </h1>
            <p className="text-sm text-white/90 leading-relaxed">
              {userName
                ? langMeta.greeting
                : "Plan meals from what's in your fridge, teach kids with stories & quizzes, track daily routines, or speak hands-free while cooking."}
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5 pt-2">
              <button
                onClick={onOpenVoice}
                className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-5 py-3 rounded-2xl bg-white text-terracotta-700 hover:bg-cream-100 text-xs sm:text-sm font-bold shadow-md transition active:scale-95"
              >
                <Mic className="w-4 h-4 shrink-0" />
                <span className="truncate">Speak {langMeta.nativeName}</span>
              </button>

              <button
                onClick={() => onNavigate("chat")}
                className="inline-flex items-center justify-center gap-2 px-3.5 sm:px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition"
              >
                <MessageCircleHeart className="w-4 h-4 shrink-0" /> Open AI Chat
              </button>
            </div>
          </div>

          {/* Quick One-Tap Kitchen Timers */}
          <div className="bg-black/15 backdrop-blur-sm border border-white/15 rounded-2xl p-4 min-w-[230px] space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-white/90 flex items-center gap-1.5">
              <Timer className="w-3.5 h-3.5" /> 1-Tap Kitchen Timers
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Tea / Chai", min: 5 },
                { label: "Boil Milk", min: 4 },
                { label: "Cooker 10m", min: 10 },
                { label: "Study 20m", min: 20 },
              ].map((t) => (
                <button
                  key={t.label}
                  onClick={() => onStartQuickTimer(t.label, t.min)}
                  className="px-2.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-left transition"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Today's Morning Briefing Card */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-saffron-100 text-saffron-600 shrink-0">
            <Sun className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#26201B]">
              Today&apos;s Family Briefing
            </h2>
            <p className="text-xs text-[#5D4F44] leading-relaxed">
              {pendingTasks.length > 0
                ? `${pendingTasks.length} routine tasks left — next: "${nextTask.title}".`
                : "All today's routine tasks are complete!"}{" "}
              {pendingGroceries > 0
                ? `${pendingGroceries} grocery item(s) pending (${pendingGroceriesList
                    .slice(0, 2)
                    .map((g) => g.name)
                    .join(", ")}).`
                : "Grocery list is clear."}{" "}
              {dueStaplesCount > 0 && (
                <span className="font-semibold text-terracotta-700">
                  {dueStaplesCount} pantry staple(s) running low/due.{" "}
                </span>
              )}
              Kids Star Jar: <span className="font-bold">{kidsStars} stars</span>.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={onSpeakBriefing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shadow-sm transition"
          >
            <Volume2 className="w-3.5 h-3.5" /> Listen Briefing
          </button>
          <button
            onClick={() => onNavigate("chat")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-sage-50 hover:bg-sage-100 text-sage-700 border border-sage-200 text-xs font-bold transition"
          >
            <Camera className="w-3.5 h-3.5" /> Snap Photo
          </button>
        </div>
      </div>

      {/* 4 Core Pillar Interactive Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          onClick={() => onNavigate("kitchen")}
          className="text-left bg-white hover:border-terracotta-400 active:scale-[0.99] rounded-2xl sm:rounded-3xl border border-[#E8DAC6] p-3.5 sm:p-5 shadow-sm transition group flex flex-col justify-between space-y-2.5 sm:space-y-3"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-terracotta-50 text-terracotta-600 group-hover:scale-105 transition">
              <ChefHat className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <span className="text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full bg-cream-100 text-[#5C4E43] inline-flex items-center gap-1">
              <ShoppingBasket className="w-3 h-3" /> {pendingGroceries}
            </span>
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-lg font-bold text-[#26201B]">
              Smart Kitchen
            </h3>
            <p className="text-[11px] sm:text-xs text-[#6E6054] mt-0.5 sm:mt-1 line-clamp-2">
              Recipe summaries, voice cook &amp; smart grocery list.
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate("kids")}
          className="text-left bg-white hover:border-sage-500 active:scale-[0.99] rounded-2xl sm:rounded-3xl border border-[#E8DAC6] p-3.5 sm:p-5 shadow-sm transition group flex flex-col justify-between space-y-2.5 sm:space-y-3"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-sage-50 text-sage-600 group-hover:scale-105 transition">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <span className="text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full bg-saffron-100 text-saffron-600 inline-flex items-center gap-1">
              <Star className="w-3 h-3 fill-current" /> {kidsStars}
            </span>
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-lg font-bold text-[#26201B]">
              Kids Studio
            </h3>
            <p className="text-[11px] sm:text-xs text-[#6E6054] mt-0.5 sm:mt-1 line-clamp-2">
              Stories, homework help, read-aloud &amp; quizzes.
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate("routines")}
          className="text-left bg-white hover:border-terracotta-400 active:scale-[0.99] rounded-2xl sm:rounded-3xl border border-[#E8DAC6] p-3.5 sm:p-5 shadow-sm transition group flex flex-col justify-between space-y-2.5 sm:space-y-3"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-saffron-50 text-saffron-600 group-hover:scale-105 transition">
              <CalendarCheck2 className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <span className="text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full bg-sage-50 text-sage-700">
              {doneCount}/{routines.length}
            </span>
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-lg font-bold text-[#26201B]">
              Family Routines
            </h3>
            <p className="text-[11px] sm:text-xs text-[#6E6054] mt-0.5 sm:mt-1 line-clamp-2">
              {nextTask ? `Next: ${nextTask.title}` : "All tasks done!"}
            </p>
          </div>
        </button>

        <button
          onClick={() => onNavigate("innovations")}
          className="text-left bg-white hover:border-terracotta-400 active:scale-[0.99] rounded-2xl sm:rounded-3xl border border-[#E8DAC6] p-3.5 sm:p-5 shadow-sm transition group flex flex-col justify-between space-y-2.5 sm:space-y-3"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-[#FFF3EB] text-terracotta-600 group-hover:scale-105 transition">
              <Lightbulb className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <span className="text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 py-1 rounded-full bg-cream-100 text-[#5C4E43]">
              Coach
            </span>
          </div>
          <div>
            <h3 className="font-display text-sm sm:text-lg font-bold text-[#26201B]">
              Ideas &amp; Care
            </h3>
            <p className="text-[11px] sm:text-xs text-[#6E6054] mt-0.5 sm:mt-1 line-clamp-2">
              Action plans for home ideas &amp; calm breathing.
            </p>
          </div>
        </button>
      </div>

      {/* Quick Start Prompts in Selected Language */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#26201B]">
            Quick Daily Helpers ({langMeta.nativeName})
          </h3>
          <span className="text-xs text-[#7A6B5D]">Tap to ask AI instantly</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {langMeta.quickPrompts.map((qp) => (
            <button
              key={qp.label}
              onClick={() => onQuickChat(qp.prompt)}
              className="text-left p-3.5 rounded-2xl bg-cream-50 hover:bg-terracotta-50 border border-[#EDE0CE] hover:border-terracotta-400 transition space-y-1"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-terracotta-600">
                {qp.category}
              </span>
              <p className="text-xs font-bold text-[#26201B]">{qp.label}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
