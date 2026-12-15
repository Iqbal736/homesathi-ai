"use client";

import {
  CalendarDays,
  CheckCircle2,
  Loader2,
  ShoppingBasket,
  Sparkles,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import { HEALTH_FILTER_OPTIONS } from "@/lib/defaultData";
import { getLanguageOption } from "@/lib/languages";
import {
  GroceryCategory,
  HealthFilterTag,
  LanguageCode,
  MealPlanDay,
} from "@/lib/types";

interface WeeklyMealPlannerProps {
  language: LanguageCode;
  dietPreference: string;
  healthFilters: HealthFilterTag[];
  kidsAges: string;
  customApiKey?: string;
  mealPlan: MealPlanDay[];
  onChangeMealPlan: (next: MealPlanDay[]) => void;
  onToggleHealthFilter: (tag: HealthFilterTag) => void;
  onAddGroceries: (
    items: { name: string; quantity: string; category: GroceryCategory }[]
  ) => void;
  onSpeakText: (text: string, lang: LanguageCode) => void;
}

export function WeeklyMealPlanner({
  language,
  dietPreference,
  healthFilters,
  kidsAges,
  customApiKey = "",
  mealPlan,
  onChangeMealPlan,
  onToggleHealthFilter,
  onAddGroceries,
  onSpeakText,
}: WeeklyMealPlannerProps) {
  const [selectedIdx, setSelectedIdx] = useState(() => {
    const jsDay = new Date().getDay(); // 0=Sun..6=Sat
    return jsDay === 0 ? 6 : jsDay - 1;
  });
  const [loading, setLoading] = useState(false);
  const [weeklyGroceries, setWeeklyGroceries] = useState<
    { name: string; quantity: string; category: GroceryCategory }[]
  >([
    { name: "Moong Dal & Toor Dal", quantity: "1 kg each", category: "Pantry & Spices" },
    { name: "Fresh Paneer", quantity: "400 g", category: "Dairy" },
    { name: "Spinach & Seasonal Veggies", quantity: "2 kg", category: "Produce" },
    { name: "Poha, Oats & Suji", quantity: "1 pack each", category: "Pantry & Spices" },
  ]);
  const [added, setAdded] = useState(false);

  const langMeta = getLanguageOption(language);
  const activeDay = mealPlan[selectedIdx] ?? mealPlan[0];

  const handleGenerateWeek = async () => {
    setLoading(true);
    setAdded(false);
    try {
      const res = await fetch("/api/meal-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language,
          dietPreference,
          healthFilters,
          kidsAges,
          customApiKey,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.days) && data.days.length > 0) {
          onChangeMealPlan(data.days);
        }
        if (Array.isArray(data.groceries) && data.groceries.length > 0) {
          setWeeklyGroceries(data.groceries);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const updateField = (
    field: "breakfast" | "tiffin" | "dinner",
    value: string
  ) => {
    const next = mealPlan.map((d, i) =>
      i === selectedIdx ? { ...d, [field]: value } : d
    );
    onChangeMealPlan(next);
  };

  return (
    <div className="space-y-5">
      {/* Header + Health Filters */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sage-50 text-sage-700 text-[11px] font-bold border border-sage-200">
              <CalendarDays className="w-3.5 h-3.5" /> 7-Day Tiffin &amp; Meal
              Planner
            </span>
            <h2 className="font-display text-xl font-bold text-[#26201B] mt-1.5">
              Never Wonder &ldquo;What to Cook Today?&rdquo;
            </h2>
            <p className="text-xs text-[#6E6054]">
              Plan Monday–Sunday with dietary filters in{" "}
              <span className="font-bold text-terracotta-600">
                {langMeta.nativeName}
              </span>
              , and auto-sync your weekly groceries.
            </p>
          </div>

          <button
            onClick={() => void handleGenerateWeek()}
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-sm transition"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Planning 7 Days...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> 1-Tap Plan My Week with AI
              </>
            )}
          </button>
        </div>

        {/* Personalized Dietary & Health Filter Pills */}
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A6B5D]">
            Family Health &amp; Diet Filters ({dietPreference}):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {HEALTH_FILTER_OPTIONS.map((tag) => {
              const active = healthFilters.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() => onToggleHealthFilter(tag)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    active
                      ? "bg-sage-600 text-white border-sage-600 shadow-sm"
                      : "bg-cream-50 text-[#4A3E35] border-[#E6D7C3] hover:border-sage-500"
                  }`}
                >
                  {active ? "✓ " : "+ "}
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Mobile-first Day Selector + Active Day Editor */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-4">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {mealPlan.map((d, idx) => (
            <button
              key={d.day}
              onClick={() => setSelectedIdx(idx)}
              className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                selectedIdx === idx
                  ? "bg-[#26201B] text-white shadow-sm"
                  : "bg-cream-100 text-[#4A3E35] hover:bg-cream-200"
              }`}
            >
              {d.day.slice(0, 3)}
              <span className="hidden sm:inline">{d.day.slice(3)}</span>
            </button>
          ))}
        </div>

        {activeDay && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#26201B]">
                {activeDay.day}&apos;s Menu
              </h3>
              <button
                onClick={() =>
                  onSpeakText(
                    `${activeDay.day} menu. Breakfast: ${activeDay.breakfast}. Tiffin: ${activeDay.tiffin}. Dinner: ${activeDay.dinner}.`,
                    language
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-terracotta-50 hover:bg-terracotta-100 text-terracotta-700 text-xs font-bold"
              >
                <Volume2 className="w-3.5 h-3.5" /> Listen Day
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(
                [
                  { key: "breakfast", label: "Breakfast" },
                  { key: "tiffin", label: "Kids / Work Tiffin" },
                  { key: "dinner", label: "Family Dinner" },
                ] as const
              ).map((slot) => (
                <div
                  key={slot.key}
                  className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-3 space-y-1.5"
                >
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-terracotta-600">
                    {slot.label}
                  </label>
                  <input
                    type="text"
                    value={activeDay[slot.key]}
                    onChange={(e) => updateField(slot.key, e.target.value)}
                    className="w-full bg-white border border-[#E2D2BD] rounded-xl px-3 py-2 text-base sm:text-sm font-medium text-[#26201B]"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sync Weekly Groceries */}
        <div className="pt-3 border-t border-[#F0E5D5] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[#6E6054]">
            Ready with{" "}
            <span className="font-bold text-[#26201B]">
              {weeklyGroceries.length} weekly staple &amp; produce items
            </span>
          </p>
          <button
            onClick={() => {
              onAddGroceries(weeklyGroceries);
              setAdded(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-bold shadow-sm transition"
          >
            {added ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Added Week&apos;s Groceries
              </>
            ) : (
              <>
                <ShoppingBasket className="w-4 h-4" /> Add Week&apos;s Groceries
                to List
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
