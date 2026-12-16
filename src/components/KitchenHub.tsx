"use client";

import {
  AlertTriangle,
  CalendarDays,
  Camera,
  Check,
  ChefHat,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flame,
  PartyPopper,
  Plus,
  Refrigerator,
  Share2,
  ShoppingBasket,
  Sparkles,
  Timer,
  Trash2,
  Users,
  Volume2,
  Youtube,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { GuestFestivalPanel } from "@/components/GuestFestivalPanel";
import {
  getStapleStatus,
  PantryRefillPanel,
} from "@/components/PantryRefillPanel";
import { VideoRecipeStudio } from "@/components/VideoRecipeStudio";
import { WeeklyMealPlanner } from "@/components/WeeklyMealPlanner";
import { PANTRY_INGREDIENTS, STARTER_RECIPES } from "@/lib/defaultData";
import { fileToCompactDataUrl } from "@/lib/imageResize";
import {
  GroceryCategory,
  GroceryItem,
  HealthFilterTag,
  LanguageCode,
  MealPlanDay,
  PantryStaple,
  RecipeData,
  RecipeSearchResponse,
} from "@/lib/types";

export type KitchenSubTab =
  | "video"
  | "planner"
  | "cook"
  | "fridge"
  | "guests"
  | "refill"
  | "grocery";

interface KitchenHubProps {
  language: LanguageCode;
  dietPreference: string;
  healthFilters: HealthFilterTag[];
  kidsAges: string;
  customApiKey?: string;
  spokenSearchTrigger?: { text: string; nonce: number } | null;
  requestedSubTab?: { tab: KitchenSubTab; nonce: number } | null;
  savedVideoResult?: RecipeSearchResponse | null;
  onVideoResultLoaded?: (res: RecipeSearchResponse) => void;
  onVideoTriggerConsumed?: (nonce: number) => void;
  isListening: boolean;
  isSpeaking: boolean;
  onStartVoiceSearch: () => void;
  onStopVoiceSearch: () => void;
  onStopSpeaking: () => void;
  activeRecipe: RecipeData;
  onSelectRecipe: (recipe: RecipeData) => void;
  groceries: GroceryItem[];
  onAddGroceries: (
    items: { name: string; quantity: string; category: GroceryCategory }[]
  ) => void;
  onToggleGrocery: (id: string) => void;
  onDeleteGrocery: (id: string) => void;
  onClearCheckedGroceries: () => void;
  mealPlan: MealPlanDay[];
  onChangeMealPlan: (next: MealPlanDay[]) => void;
  onToggleHealthFilter: (tag: HealthFilterTag) => void;
  staples: PantryStaple[];
  onRestockStaple: (id: string) => void;
  onAddStaple: (item: Omit<PantryStaple, "id" | "lastRestockedIso">) => void;
  onDeleteStaple: (id: string) => void;
  onStartTimer: (label: string, minutes: number) => void;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onAskAiForRecipe: (prompt: string) => void;
  onScanFridgePhoto: (imageDataUrl: string) => void;
}

const CATEGORIES: GroceryCategory[] = [
  "Produce",
  "Dairy",
  "Pantry & Spices",
  "Snacks & Bakery",
  "Household",
];

export function KitchenHub({
  language,
  dietPreference,
  healthFilters,
  kidsAges,
  customApiKey,
  spokenSearchTrigger,
  requestedSubTab,
  savedVideoResult,
  onVideoResultLoaded,
  onVideoTriggerConsumed,
  isListening,
  isSpeaking,
  onStartVoiceSearch,
  onStopVoiceSearch,
  onStopSpeaking,
  activeRecipe,
  onSelectRecipe,
  groceries,
  onAddGroceries,
  onToggleGrocery,
  onDeleteGrocery,
  onClearCheckedGroceries,
  mealPlan,
  onChangeMealPlan,
  onToggleHealthFilter,
  staples,
  onRestockStaple,
  onAddStaple,
  onDeleteStaple,
  onStartTimer,
  onSpeakText,
  onAskAiForRecipe,
  onScanFridgePhoto,
}: KitchenHubProps) {
  const [subTab, setSubTab] = useState<KitchenSubTab>(
    requestedSubTab?.tab || "video"
  );
  const dueStaplesCount = staples.filter((s) => getStapleStatus(s).dueSoon).length;
  const fridgePhotoRef = useRef<HTMLInputElement>(null);
  const [servings, setServings] = useState<number>(activeRecipe.servings || 4);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (requestedSubTab?.tab) {
      setSubTab(requestedSubTab.tab);
    }
  }, [requestedSubTab]);

  useEffect(() => {
    setServings(activeRecipe.servings || 4);
    setStepIdx(0);
  }, [activeRecipe]);
  const [selectedFridge, setSelectedFridge] = useState<string[]>([
    "Cooked Rice",
    "Potatoes",
  ]);
  const [customPantry, setCustomPantry] = useState("");
  const [newItemName, setNewItemName] = useState("");
  const [newItemQty, setNewItemQty] = useState("1 pack");
  const [newItemCat, setNewItemCat] = useState<GroceryCategory>("Produce");
  const [copiedNotice, setCopiedNotice] = useState(false);

  const scaleFactor = servings / (activeRecipe.servings || 4);
  const currentStep = activeRecipe.steps[stepIdx] ?? activeRecipe.steps[0];

  const formatScaledQty = (qty: number) => {
    const val = Math.round(qty * scaleFactor * 10) / 10;
    return Number.isInteger(val) ? String(val) : val.toFixed(1);
  };

  const toggleFridgeItem = (item: string) => {
    setSelectedFridge((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleAddGroceryForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    onAddGroceries([
      {
        name: newItemName.trim(),
        quantity: newItemQty.trim() || "1",
        category: newItemCat,
      },
    ]);
    setNewItemName("");
  };

  const handleShareList = async () => {
    const unchecked = groceries.filter((g) => !g.checked);
    const lines = [
      "HomeSathi Smart Grocery List:",
      ...unchecked.map((g) => `- ${g.name} (${g.quantity}) [${g.category}]`),
    ].join("\n");

    if (navigator.share) {
      try {
        await navigator.share({ title: "Grocery List", text: lines });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(lines);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2200);
  };

  return (
    <div className="space-y-5">
      {/* Sub-navigation Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          onClick={() => setSubTab("video")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition ${
            subTab === "video"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <Youtube className="w-4 h-4" /> Recipe Finder &amp; Food Summary
        </button>

        <button
          onClick={() => setSubTab("cook")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition ${
            subTab === "cook"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <ChefHat className="w-4 h-4" /> Voice Cook Mode
        </button>

        <button
          onClick={() => setSubTab("fridge")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition ${
            subTab === "fridge"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <Refrigerator className="w-4 h-4" /> Fridge &amp; Leftovers
        </button>

        <button
          onClick={() => setSubTab("planner")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition ${
            subTab === "planner"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <CalendarDays className="w-4 h-4" /> Weekly Planner
        </button>

        <button
          onClick={() => setSubTab("guests")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition ${
            subTab === "guests"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <PartyPopper className="w-4 h-4" /> Guests &amp; Festival
        </button>

        <button
          onClick={() => setSubTab("refill")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition ${
            subTab === "refill"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <AlertTriangle className="w-4 h-4" /> Refill Alerts
          {dueStaplesCount > 0 ? ` (${dueStaplesCount})` : ""}
        </button>

        <button
          onClick={() => setSubTab("grocery")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition ${
            subTab === "grocery"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <ShoppingBasket className="w-4 h-4" /> Grocery (
          {groceries.filter((g) => !g.checked).length})
        </button>
      </div>

      {/* TAB 0: WEB & YOUTUBE VIDEO VOICE-OVER */}
      {subTab === "video" && (
        <VideoRecipeStudio
          language={language}
          customApiKey={customApiKey}
          spokenSearchTrigger={spokenSearchTrigger}
          savedResult={savedVideoResult}
          onResultLoaded={onVideoResultLoaded}
          onTriggerConsumed={onVideoTriggerConsumed}
          isListening={isListening}
          isSpeaking={isSpeaking}
          onStartVoiceSearch={onStartVoiceSearch}
          onStopVoiceSearch={onStopVoiceSearch}
          onSpeakText={onSpeakText}
          onStopSpeaking={onStopSpeaking}
          onStartTimer={onStartTimer}
          onAddGroceries={onAddGroceries}
          onLoadIntoCookMode={(recipe) => {
            onSelectRecipe(recipe);
            setStepIdx(0);
            setServings(recipe.servings || 4);
            setSubTab("cook");
          }}
        />
      )}

      {/* TAB 1: VOICE COOK MODE */}
      {subTab === "cook" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Recipe selector + Ingredients */}
          <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 space-y-4 shadow-sm">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-terracotta-600 mb-2">
                Quick Recipes
              </p>
              <div className="space-y-1.5">
                {STARTER_RECIPES.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      onSelectRecipe(r);
                      setServings(r.servings);
                      setStepIdx(0);
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-semibold transition border ${
                      activeRecipe.id === r.id
                        ? "bg-terracotta-50 border-terracotta-500 text-terracotta-700"
                        : "bg-cream-50 border-transparent hover:border-[#E2D2BD] text-[#3F352D]"
                    }`}
                  >
                    <p>{r.title}</p>
                    <p className="text-[11px] font-normal text-[#7A6B5D] mt-0.5">
                      {r.prepTime} • {r.tags.join(" · ")}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Serving scaler */}
            <div className="pt-2 border-t border-[#F0E5D5]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#3F352D] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-terracotta-600" />
                  Scale Servings
                </span>
                <div className="flex gap-1">
                  {[2, 4, 6, 8].map((n) => (
                    <button
                      key={n}
                      onClick={() => setServings(n)}
                      className={`w-7 h-7 rounded-lg text-xs font-bold transition ${
                        servings === n
                          ? "bg-terracotta-500 text-white"
                          : "bg-cream-100 text-[#5C4E43] hover:bg-cream-200"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="space-y-1.5 text-xs">
                {activeRecipe.ingredients.map((ing, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between py-1 border-b border-dashed border-[#EFE3D2] last:border-0"
                  >
                    <span className="text-[#2E2620]">{ing.item}</span>
                    <span className="font-bold text-terracotta-700 shrink-0 ml-2">
                      {formatScaledQty(ing.qty)} {ing.unit}
                    </span>
                  </li>
                ))}
              </ul>

              <button
                onClick={() =>
                  onAddGroceries(
                    activeRecipe.ingredients.map((ing) => ({
                      name: ing.item,
                      quantity: `${formatScaledQty(ing.qty)} ${ing.unit}`,
                      category: ing.category,
                    }))
                  )
                }
                className="mt-3 w-full py-2 rounded-xl bg-sage-50 hover:bg-sage-100 text-sage-700 border border-sage-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
              >
                <ShoppingBasket className="w-3.5 h-3.5" /> Add Ingredients to Grocery
              </button>
            </div>
          </div>

          {/* Hands-Free Step Card */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E8DAC6] p-6 shadow-sm flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-saffron-100 text-saffron-600 text-[11px] font-bold">
                    <Flame className="w-3 h-3" /> {activeRecipe.prepTime}
                  </span>
                  <h2 className="font-display text-2xl font-bold text-[#26201B] mt-2">
                    {activeRecipe.title}
                  </h2>
                </div>
                <span className="text-xs font-bold px-3 py-1.5 rounded-full bg-cream-100 text-[#5C4E43]">
                  Step {stepIdx + 1} of {activeRecipe.steps.length}
                </span>
              </div>

              {/* Progress bar */}
              <div className="h-2 w-full bg-cream-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-terracotta-500 transition-all duration-300"
                  style={{
                    width: `${((stepIdx + 1) / activeRecipe.steps.length) * 100}%`,
                  }}
                />
              </div>

              {/* Big readable instruction */}
              <div className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-6 space-y-4">
                <p className="text-lg md:text-xl font-medium text-[#26201B] leading-relaxed">
                  {currentStep?.instruction}
                </p>

                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    onClick={() =>
                      onSpeakText(
                        `Step ${stepIdx + 1}. ${currentStep?.instruction || ""}`,
                        language
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-sm font-semibold shadow-sm transition"
                  >
                    <Volume2 className="w-4 h-4" /> Read Step Aloud
                  </button>

                  {currentStep?.timerMinutes && (
                    <button
                      onClick={() =>
                        onStartTimer(
                          currentStep.timerLabel || `Step ${stepIdx + 1}`,
                          currentStep.timerMinutes!
                        )
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-sm font-semibold shadow-sm transition"
                    >
                      <Timer className="w-4 h-4" /> Start{" "}
                      {currentStep.timerMinutes}m Timer
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Step controls */}
            <div className="flex items-center justify-between pt-2 border-t border-[#F0E5D5]">
              <button
                onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                disabled={stepIdx === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cream-100 hover:bg-cream-200 disabled:opacity-40 text-sm font-semibold text-[#3F352D] transition"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>

              <div className="flex gap-1.5">
                {activeRecipe.steps.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setStepIdx(i)}
                    className={`w-2.5 h-2.5 rounded-full transition ${
                      i === stepIdx ? "bg-terracotta-500 w-6" : "bg-[#E2D2BD]"
                    }`}
                    aria-label={`Go to step ${i + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={() => {
                  const next = Math.min(activeRecipe.steps.length - 1, stepIdx + 1);
                  setStepIdx(next);
                  const nextStep = activeRecipe.steps[next];
                  if (nextStep) {
                    onSpeakText(`Step ${next + 1}. ${nextStep.instruction}`, language);
                  }
                }}
                disabled={stepIdx === activeRecipe.steps.length - 1}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-40 text-sm font-semibold text-white transition"
              >
                Next Step <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FRIDGE & LEFTOVER MAGIC */}
      {subTab === "fridge" && (
        <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#26201B]">
                What&apos;s in Your Fridge or Leftover Box?
              </h2>
              <p className="text-sm text-[#6E6054] mt-1">
                Snap a photo of your fridge/veggies OR tap what you already have
                for a 15-minute zero-waste meal!
              </p>
            </div>
            <div>
              <input
                ref={fridgePhotoRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  try {
                    const url = await fileToCompactDataUrl(file);
                    onScanFridgePhoto(url);
                  } catch {
                    // ignore
                  }
                }}
              />
              <button
                onClick={() => fridgePhotoRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-sage-600 hover:bg-sage-700 text-white text-xs sm:text-sm font-bold shadow-sm transition"
              >
                <Camera className="w-4 h-4" /> Snap Fridge Photo
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {PANTRY_INGREDIENTS.map((item) => {
              const active = selectedFridge.includes(item);
              return (
                <button
                  key={item}
                  onClick={() => toggleFridgeItem(item)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-semibold border transition flex items-center gap-1.5 ${
                    active
                      ? "bg-sage-600 text-white border-sage-600 shadow-sm"
                      : "bg-cream-50 text-[#3F352D] border-[#E6D7C3] hover:border-sage-500"
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {item}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={customPantry}
              onChange={(e) => setCustomPantry(e.target.value)}
              placeholder="Add any extra item (e.g., leftover dal, cauliflower, oats)..."
              className="flex-1 bg-cream-50 border border-[#E2D2BD] rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500/40"
            />
            <button
              onClick={() => {
                const items = [
                  ...selectedFridge,
                  ...(customPantry.trim() ? [customPantry.trim()] : []),
                ];
                if (items.length === 0) return;
                onAskAiForRecipe(
                  `I have these ingredients / leftovers at home: ${items.join(
                    ", "
                  )}. Suggest an innovative, quick family recipe with steps and timers.`
                );
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-sm font-semibold shadow-sm transition shrink-0"
            >
              <Sparkles className="w-4 h-4" /> Invent Dish with AI
            </button>
          </div>
        </div>
      )}

      {/* TAB 0.5: WEEKLY TIFFIN & MEAL PLANNER */}
      {subTab === "planner" && (
        <WeeklyMealPlanner
          language={language}
          dietPreference={dietPreference}
          healthFilters={healthFilters}
          kidsAges={kidsAges}
          customApiKey={customApiKey}
          mealPlan={mealPlan}
          onChangeMealPlan={onChangeMealPlan}
          onToggleHealthFilter={onToggleHealthFilter}
          onAddGroceries={onAddGroceries}
          onSpeakText={onSpeakText}
        />
      )}

      {/* TAB 2.5: GUEST & FESTIVAL MODE */}
      {subTab === "guests" && (
        <GuestFestivalPanel
          language={language}
          dietPreference={dietPreference}
          customApiKey={customApiKey}
          onAddGroceries={onAddGroceries}
          onSpeakText={onSpeakText}
        />
      )}

      {/* TAB 2.6: STAPLE REFILL & EXPIRY ALERTS */}
      {subTab === "refill" && (
        <PantryRefillPanel
          staples={staples}
          onRestockStaple={onRestockStaple}
          onAddStaple={onAddStaple}
          onDeleteStaple={onDeleteStaple}
          onAddToGrocery={onAddGroceries}
        />
      )}

      {/* TAB 3: SMART GROCERY LIST */}
      {subTab === "grocery" && (
        <div className="bg-white rounded-3xl border border-[#E8DAC6] p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#26201B]">
                Smart Categorized Grocery List
              </h2>
              <p className="text-xs text-[#6E6054]">
                Auto-grouped by aisle — share on WhatsApp in one tap!
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleShareList}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold transition"
              >
                {copiedNotice ? (
                  <>
                    <Copy className="w-3.5 h-3.5" /> Copied!
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" /> Share / Copy List
                  </>
                )}
              </button>
              {groceries.some((g) => g.checked) && (
                <button
                  onClick={onClearCheckedGroceries}
                  className="px-3 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-xs font-semibold text-[#5C4E43]"
                >
                  Clear Checked
                </button>
              )}
            </div>
          </div>

          <form
            onSubmit={handleAddGroceryForm}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2"
          >
            <input
              type="text"
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              placeholder="Item name (e.g., Fresh Methi, Ghee)..."
              className="sm:col-span-5 bg-cream-50 border border-[#E2D2BD] rounded-xl px-3.5 py-2.5 text-sm"
            />
            <input
              type="text"
              value={newItemQty}
              onChange={(e) => setNewItemQty(e.target.value)}
              placeholder="Qty (e.g., 500 g)"
              className="sm:col-span-3 bg-cream-50 border border-[#E2D2BD] rounded-xl px-3.5 py-2.5 text-sm"
            />
            <select
              value={newItemCat}
              onChange={(e) => setNewItemCat(e.target.value as GroceryCategory)}
              className="sm:col-span-3 bg-cream-50 border border-[#E2D2BD] rounded-xl px-3 py-2.5 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="sm:col-span-1 bg-terracotta-500 hover:bg-terracotta-600 text-white rounded-xl flex items-center justify-center py-2.5"
              aria-label="Add grocery item"
            >
              <Plus className="w-5 h-5" />
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CATEGORIES.map((cat) => {
              const items = groceries.filter((g) => g.category === cat);
              if (items.length === 0) return null;
              return (
                <div
                  key={cat}
                  className="rounded-2xl border border-[#EDE0CE] bg-cream-50/70 p-4 space-y-2"
                >
                  <h3 className="text-xs font-bold uppercase tracking-wider text-terracotta-600">
                    {cat} ({items.length})
                  </h3>
                  <ul className="space-y-1.5">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 bg-white px-3 py-2 rounded-xl border border-[#EFE3D2]"
                      >
                        <button
                          onClick={() => onToggleGrocery(item.id)}
                          className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                              item.checked
                                ? "bg-sage-600 border-sage-600 text-white"
                                : "border-[#C9B79C]"
                            }`}
                          >
                            {item.checked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <span
                            className={`text-sm truncate ${
                              item.checked
                                ? "line-through text-[#9A8A7B]"
                                : "text-[#26201B] font-medium"
                            }`}
                          >
                            {item.name}
                          </span>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-[#7A6B5D]">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => onDeleteGrocery(item.id)}
                            className="p-1 text-[#9A8A7B] hover:text-red-600"
                            aria-label="Delete item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
