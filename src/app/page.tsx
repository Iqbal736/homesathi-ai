"use client";

import {
  BookOpen,
  CalendarCheck2,
  ChefHat,
  Globe,
  Home,
  Lightbulb,
  MessageCircleHeart,
  Mic,
  Settings,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { AudioPlayerBar } from "@/components/AudioPlayerBar";
import { ChatStudio } from "@/components/ChatStudio";
import { HomeDashboard } from "@/components/HomeDashboard";
import { InnovationsHub } from "@/components/InnovationsHub";
import { KidsStudio } from "@/components/KidsStudio";
import { KitchenHub, KitchenSubTab } from "@/components/KitchenHub";
import { getStapleStatus } from "@/components/PantryRefillPanel";
import { PwaInstallBanner } from "@/components/PwaInstallBanner";
import { RoutineHub } from "@/components/RoutineHub";
import { SettingsModal } from "@/components/SettingsModal";
import { TimerDock } from "@/components/TimerDock";
import { VoiceOverlay } from "@/components/VoiceOverlay";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useVoiceAssistant } from "@/hooks/useVoiceAssistant";
import {
  DEFAULT_EXPENSES,
  DEFAULT_GROCERIES,
  DEFAULT_PANTRY_STAPLES,
  DEFAULT_ROUTINES,
  DEFAULT_WEEKLY_MEAL_PLAN,
  STARTER_RECIPES,
} from "@/lib/defaultData";
import { getLanguageOption, SUPPORTED_LANGUAGES } from "@/lib/languages";
import { playTimerChime } from "@/lib/sound";
import {
  AppSettings,
  AssistantModule,
  ChatMessage,
  ExpenseEntry,
  GroceryCategory,
  GroceryItem,
  HealthFilterTag,
  KitchenTimer,
  LanguageCode,
  MealPlanDay,
  PantryStaple,
  RecipeData,
  RecipeSearchResponse,
  RoutineItem,
  RoutineSuggestion,
} from "@/lib/types";

const INITIAL_SETTINGS: AppSettings = {
  language: "en-IN",
  userName: "",
  kidsAges: "5 and 8",
  dietPreference: "Vegetarian",
  healthFilters: [],
  currencySymbol: "₹",
  autoSpeakReplies: true,
  voiceRate: 1.0,
  voiceEngine: "auto",
  customApiKey: "",
  customProvider: "auto",
};

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function HomeSathiApp() {
  const [activeTab, setActiveTab] = useState<AssistantModule>("home");
  const [settings, setSettings] = useLocalStorage<AppSettings>(
    "homesathi_settings_v1",
    INITIAL_SETTINGS
  );
  const [groceries, setGroceries] = useLocalStorage<GroceryItem[]>(
    "homesathi_groceries_v1",
    DEFAULT_GROCERIES
  );
  const [routines, setRoutines] = useLocalStorage<RoutineItem[]>(
    "homesathi_routines_v1",
    DEFAULT_ROUTINES
  );
  const [expenses, setExpenses] = useLocalStorage<ExpenseEntry[]>(
    "homesathi_expenses_v1",
    DEFAULT_EXPENSES
  );
  const [kidsStars, setKidsStars] = useLocalStorage<number>(
    "homesathi_stars_v1",
    7
  );
  const [mealPlan, setMealPlan] = useLocalStorage<MealPlanDay[]>(
    "homesathi_mealplan_v1",
    DEFAULT_WEEKLY_MEAL_PLAN
  );
  const [staples, setStaples] = useLocalStorage<PantryStaple[]>(
    "homesathi_staples_v1",
    DEFAULT_PANTRY_STAPLES
  );
  const [activeRecipe, setActiveRecipe] = useState<RecipeData>(
    STARTER_RECIPES[0]
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome-1",
      role: "assistant",
      content: getLanguageOption("en-IN").greeting,
      timestamp: "Now",
      language: "en-IN",
    },
  ]);
  const [isLoadingReply, setIsLoadingReply] = useState(false);
  const [aiMode, setAiMode] = useState<string>("");
  const [voiceOverlayOpen, setVoiceOverlayOpen] = useState(false);
  const [continuousVoice, setContinuousVoice] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [timers, setTimers] = useState<KitchenTimer[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [spokenDishQuery, setSpokenDishQuery] = useState<{
    text: string;
    nonce: number;
  } | null>(null);
  const [pendingRecommendedDish, setPendingRecommendedDish] = useState<{
    text: string;
    nonce: number;
  } | null>(null);
  const [savedVideoRecipeResult, setSavedVideoRecipeResult] =
    useState<RecipeSearchResponse | null>(null);
  const [kitchenSubTabRequest, setKitchenSubTabRequest] = useState<{
    tab: KitchenSubTab;
    nonce: number;
  } | null>(null);
  const [spokenIdeaQuery, setSpokenIdeaQuery] = useState<{
    text: string;
    nonce: number;
  } | null>(null);

  const navigateToTab = useCallback(
    (tab: AssistantModule) => {
      if (tab === "kitchen" && pendingRecommendedDish) {
        setSpokenDishQuery(pendingRecommendedDish);
        setPendingRecommendedDish(null);
        setKitchenSubTabRequest({ tab: "video", nonce: Date.now() });
      }
      setActiveTab(tab);
    },
    [pendingRecommendedDish]
  );

  const captureRecommendedRecipe = useCallback(
    (actionCard?: ChatMessage["actionCard"]) => {
      if (actionCard?.type === "recipe" && actionCard.recipe?.title) {
        setActiveRecipe(actionCard.recipe);
        setPendingRecommendedDish({
          text: actionCard.recipe.title,
          nonce: Date.now(),
        });
      }
    },
    [setActiveRecipe]
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }, []);

  // Countdown tick for Kitchen Timers
  useEffect(() => {
    const hasRunning = timers.some((t) => t.running && !t.finished);
    if (!hasRunning) return;

    const interval = setInterval(() => {
      setTimers((prev) =>
        prev.map((t) => {
          if (!t.running || t.finished) return t;
          if (t.remainingSeconds <= 1) {
            playTimerChime();
            return { ...t, remainingSeconds: 0, running: false, finished: true };
          }
          return { ...t, remainingSeconds: t.remainingSeconds - 1 };
        })
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [timers]);

  const sendMessageRef = useCallback(
    async (text: string, speakFn?: (reply: string, lang: LanguageCode, onDone?: () => void) => void, listenFn?: () => void) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      const userMsg: ChatMessage = {
        id: makeId("u"),
        role: "user",
        content: trimmed,
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        language: settings.language,
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsLoadingReply(true);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history: messages.slice(-6).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            language: settings.language,
            userName: settings.userName,
            kidsAges: settings.kidsAges,
            dietPreference: settings.dietPreference,
            healthFilters: settings.healthFilters || [],
            customApiKey: settings.customApiKey,
            customProvider: settings.customProvider,
          }),
        });

        const data = await res.json();
        if (data.mode) {
          setAiMode(data.mode);
        }
        const replyText =
          data.reply || getLanguageOption(settings.language).greeting;

        const botMsg: ChatMessage = {
          id: makeId("a"),
          role: "assistant",
          content: replyText,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          language: settings.language,
          actionCard: data.actionCard,
        };

        setMessages((prev) => [...prev, botMsg]);
        captureRecommendedRecipe(data.actionCard);

        if ((settings.autoSpeakReplies || voiceOverlayOpen) && speakFn) {
          speakFn(replyText, settings.language, () => {
            if (voiceOverlayOpen && continuousVoice && listenFn) {
              listenFn();
            }
          });
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: makeId("err"),
            role: "assistant",
            content:
              "Oops, I had trouble connecting right now. Please try again in a moment!",
            timestamp: "Now",
            language: settings.language,
          },
        ]);
      } finally {
        setIsLoadingReply(false);
      }
    },
    [
      captureRecommendedRecipe,
      continuousVoice,
      messages,
      settings.autoSpeakReplies,
      settings.customApiKey,
      settings.customProvider,
      settings.dietPreference,
      settings.kidsAges,
      settings.language,
      settings.userName,
      voiceOverlayOpen,
    ]
  );

  const voice = useVoiceAssistant({
    language: settings.language,
    rate: settings.voiceRate,
    voiceEngine: settings.voiceEngine || "auto",
    customApiKey: settings.customApiKey,
    onFinalTranscript: (transcript) => {
      if (activeTab === "kitchen" && !voiceOverlayOpen) {
        setSpokenDishQuery({ text: transcript, nonce: Date.now() });
        return;
      }
      if (activeTab === "innovations" && !voiceOverlayOpen) {
        setSpokenIdeaQuery({ text: transcript, nonce: Date.now() });
        return;
      }
      sendMessageRef(transcript, voice.speak, voice.startListening);
    },
  });

  const handleSendChat = (text: string) => {
    voice.stopSpeaking();
    sendMessageRef(text, voice.speak, voice.startListening);
  };

  const handleSendPhoto = async (
    imageDataUrl: string,
    mode: "fridge" | "homework" | "general",
    caption?: string
  ) => {
    voice.stopSpeaking();
    setActiveTab("chat");

    const label =
      caption ||
      (mode === "fridge"
        ? "What can I cook with what's in this photo?"
        : mode === "homework"
        ? "Please explain this homework question simply so I can teach my child."
        : "Please help me with this photo.");

    const userMsg: ChatMessage = {
      id: makeId("up"),
      role: "user",
      content: label,
      imageUrl: imageDataUrl,
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      language: settings.language,
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsLoadingReply(true);

    try {
      const res = await fetch("/api/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageDataUrl,
          mode,
          prompt: caption,
          language: settings.language,
          kidsAges: settings.kidsAges,
          dietPreference: settings.dietPreference,
          healthFilters: settings.healthFilters || [],
          customApiKey: settings.customApiKey,
        }),
      });
      const data = await res.json();
      if (data.mode) setAiMode(data.mode);
      const replyText =
        data.reply || "Here is what I found in your photo!";

      setMessages((prev) => [
        ...prev,
        {
          id: makeId("ap"),
          role: "assistant",
          content: replyText,
          timestamp: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          language: settings.language,
          actionCard: data.actionCard,
        },
      ]);
      captureRecommendedRecipe(data.actionCard);

      if (settings.autoSpeakReplies) {
        voice.speak(replyText, settings.language);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId("errp"),
          role: "assistant",
          content: "Could not analyze the photo right now. Please try again.",
          timestamp: "Now",
          language: settings.language,
        },
      ]);
    } finally {
      setIsLoadingReply(false);
    }
  };

  const handleSpeakBriefing = async () => {
    const pendingRoutines = routines.filter((r) => !r.done);
    const pendingGroceries = groceries.filter((g) => !g.checked);
    const namePart = settings.userName ? ` ${settings.userName}` : "";

    const rawBriefing = [
      `Good day${namePart}! Here is your family briefing.`,
      pendingRoutines.length > 0
        ? `You have ${pendingRoutines.length} tasks remaining today, starting with ${pendingRoutines
            .slice(0, 2)
            .map((r) => r.title)
            .join(" and ")}.`
        : "All of today's routine tasks are complete, great job!",
      pendingGroceries.length > 0
        ? `Your grocery list has ${pendingGroceries.length} items including ${pendingGroceries
            .slice(0, 3)
            .map((g) => g.name)
            .join(", ")}.`
        : "Your grocery list is all caught up.",
      `Your kids have ${kidsStars} stars in the Star Jar. Wishing you a calm, wonderful day!`,
    ].join(" ");

    let finalText = rawBriefing;
    if (settings.language !== "en-IN") {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: rawBriefing, language: settings.language }),
        });
        const data = await res.json();
        if (data?.translated) finalText = data.translated;
      } catch {
        // fallback to rawBriefing
      }
    }
    voice.speak(finalText, settings.language);
  };

  const handleLanguageChange = (lang: LanguageCode) => {
    setSettings((prev) => ({ ...prev, language: lang }));
    const meta = getLanguageOption(lang);
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === "welcome-1") {
        return [{ ...prev[0], content: meta.greeting, language: lang }];
      }
      return prev;
    });
    showToast(`${meta.nativeName} (${meta.name})`);
  };

  const handleAddGroceries = (
    items: { name: string; quantity: string; category: GroceryCategory }[]
  ) => {
    setGroceries((prev) => {
      const existingNames = new Set(prev.map((g) => g.name.toLowerCase()));
      const fresh = items
        .filter((item) => !existingNames.has(item.name.toLowerCase()))
        .map((item) => ({
          id: makeId("g"),
          name: item.name,
          quantity: item.quantity,
          category: item.category,
          checked: false,
        }));
      return [...fresh, ...prev];
    });
    showToast(`Added ${items.length} item(s) to Smart Grocery List`);
  };

  const handleAddRoutines = (items: RoutineSuggestion[]) => {
    setRoutines((prev) => [
      ...prev,
      ...items.map((r) => ({
        id: makeId("r"),
        title: r.title,
        timeSlot: r.timeOfDay,
        timeLabel:
          r.timeOfDay === "morning"
            ? "7:30 AM"
            : r.timeOfDay === "afternoon"
            ? "2:00 PM"
            : r.timeOfDay === "evening"
            ? "5:30 PM"
            : "9:00 PM",
        assignee: "Family" as const,
        done: false,
        durationMin: r.durationMinutes,
      })),
    ]);
    showToast(`Added ${items.length} routine task(s) to your day!`);
  };

  const handleStartTimer = (label: string, minutes: number) => {
    const secs = Math.max(5, Math.round(minutes * 60));
    setTimers((prev) => [
      ...prev,
      {
        id: makeId("t"),
        label,
        totalSeconds: secs,
        remainingSeconds: secs,
        running: true,
        finished: false,
      },
    ]);
    showToast(`Timer started: ${label} (${minutes}m)`);
  };

  const lastAssistantReply =
    [...messages].reverse().find((m) => m.role === "assistant")?.content || "";

  const navItems: { id: AssistantModule; label: string; icon: React.ReactNode }[] = [
    { id: "home", label: "Home", icon: <Home className="w-4 h-4" /> },
    {
      id: "chat",
      label: "AI Chat",
      icon: <MessageCircleHeart className="w-4 h-4" />,
    },
    { id: "kitchen", label: "Kitchen", icon: <ChefHat className="w-4 h-4" /> },
    { id: "kids", label: "Kids", icon: <BookOpen className="w-4 h-4" /> },
    {
      id: "routines",
      label: "Routines",
      icon: <CalendarCheck2 className="w-4 h-4" />,
    },
    {
      id: "innovations",
      label: "Ideas",
      icon: <Lightbulb className="w-4 h-4" />,
    },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col bg-cream-50 ${
        voice.audioState.visible ? "pb-44 md:pb-24" : "pb-24 md:pb-8"
      }`}
    >
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-cream-50/95 backdrop-blur-md border-b border-[#EDE0CE]">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <button
            onClick={() => setActiveTab("home")}
            className="flex items-center gap-2 text-left shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-terracotta-500 text-white flex items-center justify-center shadow-sm font-display font-bold text-base sm:text-lg">
              H
            </div>
            <div>
              <span className="font-display font-bold text-base sm:text-lg text-[#26201B] leading-none block">
                HomeSathi
              </span>
              <span className="text-[11px] text-[#7A6B5D] hidden sm:block">
                Family, Kitchen &amp; Kids AI
              </span>
            </div>
          </button>

          {/* Desktop Navigation Pills */}
          <nav className="hidden md:flex items-center gap-1 bg-cream-100 p-1 rounded-2xl border border-[#EDE0CE]">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => navigateToTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                    active
                      ? "bg-white text-terracotta-600 shadow-sm"
                      : "text-[#5C4E43] hover:text-[#26201B]"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: Language Picker, Voice Trigger, Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-terracotta-600 absolute left-2 pointer-events-none" />
              <select
                value={settings.language}
                onChange={(e) =>
                  handleLanguageChange(e.target.value as LanguageCode)
                }
                aria-label="Select voice and chat language"
                className="max-w-[104px] sm:max-w-none bg-white border border-[#E2D2BD] rounded-xl pl-6 sm:pl-7 pr-1.5 sm:pr-2.5 py-1.5 text-xs font-bold text-[#26201B] focus:outline-none focus:ring-2 focus:ring-terracotta-500/30 truncate"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setVoiceOverlayOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shadow-sm transition min-h-[36px]"
              title="Open Hands-Free Multilingual Voice"
            >
              <Mic className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Voice</span>
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-xl bg-white border border-[#E2D2BD] text-[#5C4E43] hover:bg-cream-100 transition min-h-[36px] min-w-[36px] flex items-center justify-center"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 pt-3.5 sm:pt-5">
        <PwaInstallBanner />
        {voice.voiceError && activeTab !== "chat" && !voiceOverlayOpen && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-red-700">
            <span>{voice.voiceError}</span>
            <button
              onClick={voice.clearVoiceError}
              className="font-bold underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}
        {activeTab === "home" && (
          <HomeDashboard
            userName={settings.userName}
            language={settings.language}
            routines={routines}
            groceries={groceries}
            kidsStars={kidsStars}
            dueStaplesCount={staples.filter((s) => getStapleStatus(s).dueSoon).length}
            onNavigate={navigateToTab}
            onOpenVoice={() => setVoiceOverlayOpen(true)}
            onStartQuickTimer={handleStartTimer}
            onQuickChat={(prompt) => {
              setActiveTab("chat");
              handleSendChat(prompt);
            }}
            onSpeakBriefing={() => void handleSpeakBriefing()}
          />
        )}

        {activeTab === "chat" && (
          <ChatStudio
            messages={messages}
            language={settings.language}
            aiMode={aiMode}
            autoSpeakReplies={settings.autoSpeakReplies}
            onToggleAutoSpeak={() => {
              const next = !settings.autoSpeakReplies;
              if (!next) voice.stopSpeaking();
              setSettings((prev) => ({ ...prev, autoSpeakReplies: next }));
            }}
            isLoading={isLoadingReply}
            isListening={voice.isListening}
            isTranscribing={voice.isTranscribing}
            isSpeaking={voice.isSpeaking}
            interimText={voice.interimText}
            voiceError={voice.voiceError}
            onClearVoiceError={voice.clearVoiceError}
            onSend={handleSendChat}
            onSendPhoto={(url, mode, cap) => void handleSendPhoto(url, mode, cap)}
            onStartListening={voice.startListening}
            onStopListening={voice.stopListening}
            onSpeakText={voice.speak}
            onStopSpeaking={voice.stopSpeaking}
            onOpenVoiceOverlay={() => setVoiceOverlayOpen(true)}
            onOpenRecipeInCookMode={(recipe) => {
              setActiveRecipe(recipe);
              setPendingRecommendedDish(null);
              setSpokenDishQuery({ text: recipe.title, nonce: Date.now() });
              setKitchenSubTabRequest({ tab: "cook", nonce: Date.now() });
              setActiveTab("kitchen");
            }}
            onOpenRecipeSummary={(recipe) => {
              setActiveRecipe(recipe);
              setPendingRecommendedDish(null);
              setSpokenDishQuery({ text: recipe.title, nonce: Date.now() });
              setKitchenSubTabRequest({ tab: "video", nonce: Date.now() });
              setActiveTab("kitchen");
            }}
            onAddGroceries={handleAddGroceries}
            onAddRoutines={handleAddRoutines}
            onAwardStar={() => setKidsStars((s) => s + 1)}
          />
        )}

        {activeTab === "kitchen" && (
          <KitchenHub
            language={settings.language}
            dietPreference={settings.dietPreference}
            healthFilters={settings.healthFilters || []}
            kidsAges={settings.kidsAges}
            customApiKey={settings.customApiKey}
            spokenSearchTrigger={spokenDishQuery}
            requestedSubTab={kitchenSubTabRequest}
            savedVideoResult={savedVideoRecipeResult}
            onVideoResultLoaded={setSavedVideoRecipeResult}
            onVideoTriggerConsumed={(nonce) =>
              setSpokenDishQuery((prev) => (prev?.nonce === nonce ? null : prev))
            }
            isListening={voice.isListening}
            isSpeaking={voice.isSpeaking}
            onStartVoiceSearch={voice.startListening}
            onStopVoiceSearch={voice.stopListening}
            onStopSpeaking={voice.stopSpeaking}
            activeRecipe={activeRecipe}
            onSelectRecipe={setActiveRecipe}
            groceries={groceries}
            onAddGroceries={handleAddGroceries}
            onToggleGrocery={(id) =>
              setGroceries((prev) =>
                prev.map((g) => (g.id === id ? { ...g, checked: !g.checked } : g))
              )
            }
            onDeleteGrocery={(id) =>
              setGroceries((prev) => prev.filter((g) => g.id !== id))
            }
            onClearCheckedGroceries={() =>
              setGroceries((prev) => prev.filter((g) => !g.checked))
            }
            mealPlan={mealPlan}
            onChangeMealPlan={setMealPlan}
            onToggleHealthFilter={(tag: HealthFilterTag) =>
              setSettings((prev) => {
                const cur = prev.healthFilters || [];
                const next = cur.includes(tag)
                  ? cur.filter((t) => t !== tag)
                  : [...cur, tag];
                return { ...prev, healthFilters: next };
              })
            }
            staples={staples}
            onRestockStaple={(id) => {
              setStaples((prev) =>
                prev.map((s) =>
                  s.id === id
                    ? { ...s, lastRestockedIso: new Date().toISOString() }
                    : s
                )
              );
              showToast("Staple marked as restocked today!");
            }}
            onAddStaple={(item) => {
              setStaples((prev) => [
                {
                  ...item,
                  id: makeId("st"),
                  lastRestockedIso: new Date().toISOString(),
                },
                ...prev,
              ]);
              showToast(`Tracking "${item.name}" every ${item.cycleDays} days!`);
            }}
            onDeleteStaple={(id) =>
              setStaples((prev) => prev.filter((s) => s.id !== id))
            }
            onStartTimer={handleStartTimer}
            onSpeakText={voice.speak}
            onAskAiForRecipe={(prompt) => {
              setActiveTab("chat");
              handleSendChat(prompt);
            }}
            onScanFridgePhoto={(url) => void handleSendPhoto(url, "fridge")}
          />
        )}

        {activeTab === "kids" && (
          <KidsStudio
            language={settings.language}
            stars={kidsStars}
            onAwardStar={() => setKidsStars((s) => s + 1)}
            onSpeakText={voice.speak}
            onAskAiForLesson={(prompt) => {
              setActiveTab("chat");
              handleSendChat(prompt);
            }}
            onScanHomeworkPhoto={(url) => void handleSendPhoto(url, "homework")}
          />
        )}

        {activeTab === "routines" && (
          <RoutineHub
            routines={routines}
            onToggleRoutine={(id) =>
              setRoutines((prev) =>
                prev.map((r) => (r.id === id ? { ...r, done: !r.done } : r))
              )
            }
            onAddRoutine={(item) => {
              setRoutines((prev) => [
                { ...item, id: makeId("r"), done: false },
                ...prev,
              ]);
              showToast(`Added "${item.title}" to routine!`);
            }}
            onDeleteRoutine={(id) =>
              setRoutines((prev) => prev.filter((r) => r.id !== id))
            }
            onResetRoutines={() => {
              setRoutines((prev) => prev.map((r) => ({ ...r, done: false })));
              showToast("Fresh day started — all routine tasks reset!");
            }}
            expenses={expenses}
            currencySymbol={settings.currencySymbol}
            onAddExpense={(entry) => {
              setExpenses((prev) => [
                { ...entry, id: makeId("e"), date: "Today" },
                ...prev,
              ]);
              showToast(`Logged ${settings.currencySymbol}${entry.amount} for ${entry.title}`);
            }}
            onDeleteExpense={(id) =>
              setExpenses((prev) => prev.filter((e) => e.id !== id))
            }
            onAskAiRoutine={(prompt) => {
              setActiveTab("chat");
              handleSendChat(prompt);
            }}
          />
        )}

        {activeTab === "innovations" && (
          <InnovationsHub
            language={settings.language}
            userName={settings.userName}
            customApiKey={settings.customApiKey}
            spokenIdeaTrigger={spokenIdeaQuery}
            isListening={voice.isListening}
            onStartVoiceInput={voice.startListening}
            onStopVoiceInput={voice.stopListening}
            onSpeakText={voice.speak}
            onAddChecklistToRoutine={handleAddRoutines}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-6xl w-full mx-auto px-4 pt-6 pb-2 text-center">
        <p className="text-xs font-medium text-[#7A6B5D]">made by Iqbal</p>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E8DAC6] shadow-[0_-4px_20px_rgba(38,32,27,0.06)] grid grid-cols-6 gap-0.5 pt-1.5 px-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))]">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigateToTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-xl text-[10px] font-bold transition min-h-[46px] ${
                active
                  ? "bg-terracotta-50 text-terracotta-600"
                  : "text-[#6E6054] active:bg-cream-100"
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full px-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* YouTube-Style Seekable Audio Bar */}
      <AudioPlayerBar
        state={voice.audioState}
        onTogglePlayPause={voice.togglePlayPause}
        onSeek={voice.seekAudio}
        onSkip={voice.skipAudioSeconds}
        onCycleSpeed={voice.cyclePlaybackRate}
        onClose={voice.stopSpeaking}
      />

      {/* Floating Multi-Timer Kitchen Dock */}
      <TimerDock
        timers={timers}
        onToggle={(id) =>
          setTimers((prev) =>
            prev.map((t) => (t.id === id ? { ...t, running: !t.running } : t))
          )
        }
        onReset={(id) =>
          setTimers((prev) =>
            prev.map((t) =>
              t.id === id
                ? {
                    ...t,
                    remainingSeconds: t.totalSeconds,
                    running: false,
                    finished: false,
                  }
                : t
            )
          )
        }
        onRemove={(id) =>
          setTimers((prev) => prev.filter((t) => t.id !== id))
        }
      />

      {/* Hands-Free Multilingual Voice Overlay */}
      <VoiceOverlay
        open={voiceOverlayOpen}
        onClose={() => {
          setVoiceOverlayOpen(false);
          voice.stopListening();
        }}
        language={settings.language}
        onChangeLanguage={handleLanguageChange}
        isListening={voice.isListening}
        isTranscribing={voice.isTranscribing}
        isSpeaking={voice.isSpeaking}
        isLoadingReply={isLoadingReply}
        interimText={voice.interimText}
        lastReply={lastAssistantReply}
        voiceError={voice.voiceError}
        continuousMode={continuousVoice}
        onToggleContinuous={() => setContinuousVoice((c) => !c)}
        onStartListen={voice.startListening}
        onStopListen={voice.stopListening}
        onStopSpeak={voice.stopSpeaking}
        onTestSpeak={voice.speak}
        onQuickPrompt={(prompt) => handleSendChat(prompt)}
      />

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onSave={(next) => {
          setSettings(next);
          showToast("Preferences saved!");
        }}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#26201B] text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
