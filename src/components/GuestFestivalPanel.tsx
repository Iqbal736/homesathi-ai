"use client";

import {
  CheckCircle2,
  Clock,
  Loader2,
  PartyPopper,
  ShoppingBasket,
  Sparkles,
  Users,
  UtensilsCrossed,
  Volume2,
} from "lucide-react";
import { useState } from "react";
import { getLanguageOption } from "@/lib/languages";
import { GroceryCategory, LanguageCode } from "@/lib/types";

interface GuestPlanData {
  title: string;
  summary: string;
  menu: { course: string; dish: string; note: string }[];
  prepTimeline: { when: string; task: string }[];
  groceries: { name: string; quantity: string; category: GroceryCategory }[];
}

interface GuestFestivalPanelProps {
  language: LanguageCode;
  dietPreference: string;
  customApiKey?: string;
  onAddGroceries: (
    items: { name: string; quantity: string; category: GroceryCategory }[]
  ) => void;
  onSpeakText: (text: string, lang: LanguageCode) => void;
}

const OCCASIONS = [
  "Family Dinner",
  "Festival Feast (Diwali / Eid / Holi)",
  "Kids Birthday Party",
  "Evening Tea & Snacks Gathering",
];

export function GuestFestivalPanel({
  language,
  dietPreference,
  customApiKey = "",
  onAddGroceries,
  onSpeakText,
}: GuestFestivalPanelProps) {
  const [guests, setGuests] = useState(12);
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<GuestPlanData | null>(null);
  const [added, setAdded] = useState(false);

  const langMeta = getLanguageOption(language);

  const generatePlan = async () => {
    setLoading(true);
    setAdded(false);
    try {
      const res = await fetch("/api/guest-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guests,
          occasion,
          dietPreference,
          language,
          customApiKey,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as GuestPlanData;
        setPlan(data);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Controls Card */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-saffron-100 text-saffron-600 text-[11px] font-bold">
            <PartyPopper className="w-3.5 h-3.5" /> Guest &amp; Festival Hosting Mode
          </span>
          <h2 className="font-display text-xl font-bold text-[#26201B] mt-1.5">
            Plan Stress-Free Meals for Guests &amp; Festivals
          </h2>
          <p className="text-xs text-[#6E6054]">
            Auto-scales your menu, make-ahead prep timeline, and bulk grocery list
            in{" "}
            <span className="font-bold text-terracotta-600">
              {langMeta.nativeName}
            </span>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#5C4E43] mb-1.5 flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-terracotta-600" /> Number of
              Guests ({guests})
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[8, 12, 15, 20, 30].map((num) => (
                <button
                  key={num}
                  onClick={() => setGuests(num)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
                    guests === num
                      ? "bg-terracotta-500 text-white"
                      : "bg-cream-100 text-[#4A3E35] hover:bg-cream-200"
                  }`}
                >
                  {num} Guests
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4E43] mb-1.5">
              Occasion
            </label>
            <select
              value={occasion}
              onChange={(e) => setOccasion(e.target.value)}
              className="w-full bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2.5 text-base sm:text-sm font-semibold"
            >
              {OCCASIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={() => void generatePlan()}
          disabled={loading}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-50 text-white text-sm font-bold shadow-sm transition"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" /> Scaling Menu for{" "}
              {guests} Guests...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> Create {guests}-Guest Hosting Plan
            </>
          )}
        </button>
      </div>

      {/* Generated Plan */}
      {plan && (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-cream-100 to-[#FDF3E4] rounded-3xl border border-[#E8D5B9] p-5 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-bold text-[#26201B]">
                  {plan.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#4A3E35] mt-1">
                  {plan.summary}
                </p>
              </div>
              <button
                onClick={() =>
                  onSpeakText(
                    `${plan.title}. ${plan.summary}. ${plan.menu
                      .map((m) => `${m.course}: ${m.dish}`)
                      .join(". ")}`,
                    language
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" /> Listen to Plan
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Scaled Menu */}
            <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-terracotta-600 flex items-center gap-1.5">
                <UtensilsCrossed className="w-3.5 h-3.5" /> Balanced Menu
              </h4>
              <ul className="space-y-2">
                {plan.menu.map((m, i) => (
                  <li
                    key={i}
                    className="bg-cream-50 border border-[#EDE0CE] rounded-xl p-2.5 text-xs"
                  >
                    <p className="text-[10px] font-bold uppercase text-terracotta-600">
                      {m.course}
                    </p>
                    <p className="font-bold text-[#26201B] mt-0.5">{m.dish}</p>
                    <p className="text-[11px] text-[#6E6054] mt-0.5">{m.note}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Prep Timeline */}
            <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-sage-700 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Make-Ahead Timeline
              </h4>
              <ul className="space-y-2">
                {plan.prepTimeline.map((p, i) => (
                  <li
                    key={i}
                    className="bg-sage-50/60 border border-sage-200 rounded-xl p-2.5 text-xs"
                  >
                    <p className="text-[10px] font-bold uppercase text-sage-700">
                      {p.when}
                    </p>
                    <p className="font-medium text-[#26201B] mt-0.5">{p.task}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bulk Scaled Groceries */}
            <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-saffron-600 flex items-center gap-1.5">
                  <ShoppingBasket className="w-3.5 h-3.5" /> Scaled Grocery List (
                  {guests} Guests)
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {plan.groceries.map((g, i) => (
                    <li
                      key={i}
                      className="flex items-center justify-between py-1.5 border-b border-dashed border-[#EFE3D2] last:border-0"
                    >
                      <span className="font-medium text-[#26201B]">{g.name}</span>
                      <span className="font-bold text-terracotta-700 shrink-0 ml-2">
                        {g.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => {
                  onAddGroceries(plan.groceries);
                  setAdded(true);
                }}
                className="w-full py-2.5 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
              >
                {added ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Added to Smart Grocery
                  </>
                ) : (
                  <>
                    <ShoppingBasket className="w-4 h-4" /> Add All to Smart Grocery
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
