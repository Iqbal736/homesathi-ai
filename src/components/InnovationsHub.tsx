"use client";

import {
  CalendarPlus,
  CheckCircle2,
  Heart,
  Lightbulb,
  ListChecks,
  Loader2,
  Mic,
  MicOff,
  Pause,
  Play,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { INNOVATIVE_IDEAS } from "@/lib/defaultData";
import { getLanguageOption } from "@/lib/languages";
import {
  IdeaChatTurn,
  LanguageCode,
  RoutineSuggestion,
} from "@/lib/types";

interface InnovationsHubProps {
  language: LanguageCode;
  userName?: string;
  customApiKey?: string;
  spokenIdeaTrigger?: { text: string; nonce: number } | null;
  isListening: boolean;
  onStartVoiceInput: () => void;
  onStopVoiceInput: () => void;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onAddChecklistToRoutine: (items: RoutineSuggestion[]) => void;
}

const STARTER_IDEAS = [
  "I want to start a weekend homemade tiffin or cake service from my kitchen",
  "I want to run a fun 30-min evening reading & phonics club for my kids and neighbors",
  "I want to cut our monthly grocery waste and save 20% on kitchen spending",
  "I want to make & sell homemade spice mixes or crochet gifts on WhatsApp",
];

export function InnovationsHub({
  language,
  userName = "",
  customApiKey = "",
  spokenIdeaTrigger,
  isListening,
  onStartVoiceInput,
  onStopVoiceInput,
  onSpeakText,
  onAddChecklistToRoutine,
}: InnovationsHubProps) {
  const [subTab, setSubTab] = useState<"coach" | "care">("coach");
  const [ideaInput, setIdeaInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [turns, setTurns] = useState<IdeaChatTurn[]>([
    {
      id: "idea-welcome",
      role: "assistant",
      message:
        "Share any idea you have in mind — starting a small home business, organizing a family project, saving money, or teaching kids in a new way. I will walk you through how to do it, what outcomes to expect, and an interactive checklist to complete it!",
      language: "en-IN",
    },
  ]);
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(
    {}
  );
  const [addedToRoutine, setAddedToRoutine] = useState<Record<string, boolean>>(
    {}
  );

  // Playbook + Breathing state
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [breathActive, setBreathActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<"Inhale" | "Hold" | "Exhale">(
    "Inhale"
  );
  const [breathSec, setBreathSec] = useState(4);

  const endRef = useRef<HTMLDivElement>(null);
  const langMeta = getLanguageOption(language);

  useEffect(() => {
    if (!breathActive) return;
    const interval = setInterval(() => {
      setBreathSec((prev) => {
        if (prev > 1) return prev - 1;
        setBreathPhase((p) => {
          if (p === "Inhale") return "Hold";
          if (p === "Hold") return "Exhale";
          return "Inhale";
        });
        return 4;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [breathActive]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, loading]);

  const sendIdea = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userTurn: IdeaChatTurn = {
      id: `iu-${Date.now()}`,
      role: "user",
      message: trimmed,
      language,
    };

    const nextTurns = [...turns, userTurn];
    setTurns(nextTurns);
    setIdeaInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/idea-coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idea: trimmed,
          history: nextTurns.slice(-8).map((t) => ({
            role: t.role,
            content: t.message,
          })),
          language,
          userName,
          customApiKey,
        }),
      });
      const data = await res.json();
      setTurns((prev) => [
        ...prev,
        {
          id: `ia-${Date.now()}`,
          role: "assistant",
          message:
            data.reply ||
            "Here is a step-by-step roadmap and checklist for your idea!",
          plan: data.plan,
          language,
        },
      ]);
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `ierr-${Date.now()}`,
          role: "assistant",
          message: "Could not reach the Idea Coach right now. Please try again.",
          language,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (spokenIdeaTrigger?.text) {
      setSubTab("coach");
      void sendIdea(spokenIdeaTrigger.text);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spokenIdeaTrigger]);

  const toggleStep = (key: string) => {
    setCheckedSteps((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-5" dir={langMeta.rtl ? "rtl" : "ltr"}>
      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setSubTab("coach")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${
            subTab === "coach"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <Sparkles className="w-4 h-4" /> Idea Conversation Coach
        </button>

        <button
          onClick={() => setSubTab("care")}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${
            subTab === "care"
              ? "bg-terracotta-500 text-white shadow-sm"
              : "bg-white border border-[#E8DAC6] text-[#4A3E35] hover:bg-cream-100"
          }`}
        >
          <Heart className="w-4 h-4" /> Mom&apos;s Calm &amp; Playbooks
        </button>
      </div>

      {/* TAB 1: CONVERSATIONAL IDEA COACH */}
      {subTab === "coach" && (
        <div className="bg-white rounded-3xl border border-[#E8DAC6] shadow-sm overflow-hidden flex flex-col">
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-cream-100 to-[#FDF3E4] border-b border-[#EDE0CE] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-[#26201B]">
                Turn Your Idea Into an Action Plan
              </h2>
              <p className="text-xs text-[#6E6054]">
                Tell me any idea — get <strong>How to do it</strong>,{" "}
                <strong>Expected outcomes</strong>, and{" "}
                <strong>What you must do to complete it</strong> (in{" "}
                <span className="font-bold text-terracotta-600">
                  {langMeta.nativeName}
                </span>
                ).
              </p>
            </div>
          </div>

          {/* Starter Idea Pills */}
          <div className="px-4 py-2.5 bg-cream-50 border-b border-[#F2E8D9] flex gap-2 overflow-x-auto">
            {STARTER_IDEAS.map((sample) => (
              <button
                key={sample}
                onClick={() => void sendIdea(sample)}
                className="shrink-0 text-xs px-3 py-1.5 rounded-full bg-white border border-[#E6D7C3] hover:border-terracotta-500 hover:bg-terracotta-50 text-[#3F352D] transition"
              >
                {sample}
              </button>
            ))}
          </div>

          {/* Conversation Feed */}
          <div className="p-3.5 sm:p-5 space-y-4 max-h-[52dvh] sm:max-h-[60vh] overflow-y-auto">
            {turns.map((turn) => {
              const isUser = turn.role === "user";
              return (
                <div
                  key={turn.id}
                  className={`flex flex-col ${
                    isUser ? "items-end" : "items-start"
                  } space-y-2.5`}
                >
                  <div
                    className={`max-w-[90%] md:max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                      isUser
                        ? "bg-terracotta-500 text-white rounded-br-sm"
                        : "bg-cream-100 text-[#26201B] border border-[#E8DAC6] rounded-bl-sm"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{turn.message}</p>
                    {!isUser && (
                      <div className="mt-2 pt-1.5 border-t border-[#E6D7C3]/70 flex justify-end">
                        <button
                          onClick={() =>
                            onSpeakText(
                              turn.plan
                                ? `${turn.message}. ${turn.plan.firstStepToday}`
                                : turn.message,
                              turn.language
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-600 hover:text-terracotta-700"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Listen
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Structured Idea Action Blueprint */}
                  {!isUser && turn.plan && (
                    <div className="w-full max-w-[96%] bg-cream-50/70 border border-[#E5D4BE] rounded-3xl p-4 md:p-5 space-y-4 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-lg font-bold text-[#26201B]">
                            {turn.plan.title}
                          </h3>
                          {turn.plan.summary && (
                            <p className="text-xs text-[#5D4F44] mt-0.5">
                              {turn.plan.summary}
                            </p>
                          )}
                        </div>
                        {turn.plan.whatToComplete.length > 0 && (
                          <button
                            onClick={() => {
                              onAddChecklistToRoutine(
                                turn.plan!.whatToComplete.map((w) => ({
                                  title: w.task,
                                  timeOfDay: "afternoon",
                                  durationMinutes: 20,
                                }))
                              );
                              setAddedToRoutine((p) => ({
                                ...p,
                                [turn.id]: true,
                              }));
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-bold transition shrink-0"
                          >
                            {addedToRoutine[turn.id] ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Added to
                                Routine
                              </>
                            ) : (
                              <>
                                <CalendarPlus className="w-3.5 h-3.5" /> Add
                                Steps to My Routine
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {/* 1. How to Do It */}
                        <div className="bg-white rounded-2xl border border-[#EDE0CE] p-3.5 space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-terracotta-600 flex items-center gap-1.5">
                            <Target className="w-3.5 h-3.5" /> How to Do It
                          </h4>
                          <ol className="space-y-1.5 text-xs text-[#2E2620] list-decimal list-inside">
                            {turn.plan.howToDoIt.map((step, i) => (
                              <li key={i} className="leading-relaxed">
                                {step}
                              </li>
                            ))}
                          </ol>
                        </div>

                        {/* 2. Expected Outcomes */}
                        <div className="bg-white rounded-2xl border border-[#EDE0CE] p-3.5 space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-sage-700 flex items-center gap-1.5">
                            <TrendingUp className="w-3.5 h-3.5" /> Expected
                            Outcomes
                          </h4>
                          <ul className="space-y-1.5 text-xs text-[#2E2620]">
                            {turn.plan.expectedOutcomes.map((out, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-1.5 leading-relaxed"
                              >
                                <span className="text-sage-600 font-bold">•</span>
                                <span>{out}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* 3. What You Must Do to Complete It */}
                        <div className="bg-white rounded-2xl border border-[#EDE0CE] p-3.5 space-y-2">
                          <h4 className="text-xs font-bold uppercase tracking-wider text-saffron-600 flex items-center gap-1.5">
                            <ListChecks className="w-3.5 h-3.5" /> To Complete It
                          </h4>
                          <ul className="space-y-1.5">
                            {turn.plan.whatToComplete.map((item, i) => {
                              const k = `${turn.id}-task-${i}`;
                              const done = !!completedTasks[k];
                              return (
                                <li key={k}>
                                  <button
                                    onClick={() =>
                                      setCompletedTasks((p) => ({
                                        ...p,
                                        [k]: !p[k],
                                      }))
                                    }
                                    className={`w-full text-left text-xs p-2 rounded-xl border flex items-start gap-2 transition ${
                                      done
                                        ? "bg-sage-50 border-sage-200 line-through text-sage-800"
                                        : "bg-cream-50/70 border-[#EFE3D2] text-[#26201B]"
                                    }`}
                                  >
                                    <CheckCircle2
                                      className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                        done
                                          ? "text-sage-600"
                                          : "text-[#C9B79C]"
                                      }`}
                                    />
                                    <span className="flex-1">{item.task}</span>
                                    <span className="text-[10px] font-bold text-[#7A6B5D] shrink-0">
                                      {item.estimatedTime}
                                    </span>
                                  </button>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      </div>

                      {turn.plan.firstStepToday && (
                        <div className="bg-saffron-50 border border-saffron-100 rounded-2xl px-3.5 py-2.5 text-xs text-[#4A3918]">
                          <span className="font-bold">10-Minute First Step Today: </span>
                          {turn.plan.firstStepToday}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#6E6054] bg-cream-100 border border-[#E8DAC6] rounded-2xl px-4 py-3 w-fit">
                <Loader2 className="w-4 h-4 animate-spin text-terracotta-600" />
                Building your step-by-step plan &amp; expected outcomes...
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Idea Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendIdea(ideaInput);
            }}
            className="p-3 md:p-4 bg-cream-50 border-t border-[#EDE0CE] flex items-center gap-2"
          >
            <button
              type="button"
              onClick={isListening ? onStopVoiceInput : onStartVoiceInput}
              className={`p-3 rounded-2xl transition shrink-0 ${
                isListening
                  ? "bg-terracotta-600 text-white animate-pulse"
                  : "bg-white border border-[#E2D2BD] text-terracotta-600 hover:bg-terracotta-50"
              }`}
              title="Speak your idea"
            >
              {isListening ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>

            <input
              type="text"
              value={ideaInput}
              onChange={(e) => setIdeaInput(e.target.value)}
              placeholder="Share your idea or ask a follow-up (e.g., How much should I charge?)..."
              className="flex-1 min-w-0 bg-white border border-[#E2D2BD] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-terracotta-500/40"
            />

            <button
              type="submit"
              disabled={!ideaInput.trim() || loading}
              className="p-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-40 text-white transition shrink-0"
              aria-label="Send idea"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: MOM'S CALM BREATHING + PLAYBOOKS */}
      {subTab === "care" && (
        <div className="space-y-5">
          <div className="bg-gradient-to-br from-[#FFF4EC] to-[#FDE8DB] rounded-3xl border border-[#F2D1BE] p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-md">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/80 text-terracotta-700 text-[11px] font-bold">
                <Heart className="w-3 h-3 fill-current" /> Mom&apos;s 2-Min Recharge
              </span>
              <h2 className="font-display text-xl font-bold text-[#26201B]">
                Guided Calm Breathing Circle
              </h2>
              <p className="text-xs text-[#5D4F44]">
                Take 2 quiet minutes between school rush and dinner prep — you matter
                too.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  onClick={() => {
                    if (!breathActive) {
                      setBreathPhase("Inhale");
                      setBreathSec(4);
                    }
                    setBreathActive((b) => !b);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-bold shadow-sm transition"
                >
                  {breathActive ? (
                    <>
                      <Pause className="w-4 h-4" /> Pause Breathing
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" /> Start Calm Minute
                    </>
                  )}
                </button>
                <button
                  onClick={() =>
                    onSpeakText(
                      "Take a slow deep breath in for 4 seconds. Hold gently for 4 seconds. Breathe out slowly for 4 seconds. You are doing a wonderful job today.",
                      language
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-cream-100 text-[#3F352D] text-xs font-semibold border border-[#E8CEBC] transition"
                >
                  <Volume2 className="w-4 h-4" /> Voice Affirmation
                </button>
              </div>
            </div>

            <div
              className={`w-36 h-36 rounded-full flex flex-col items-center justify-center transition-all duration-1000 border-4 shrink-0 ${
                breathActive
                  ? breathPhase === "Inhale"
                    ? "scale-110 bg-terracotta-500 text-white border-white shadow-xl"
                    : breathPhase === "Hold"
                    ? "scale-110 bg-saffron-500 text-white border-white shadow-lg"
                    : "scale-95 bg-sage-600 text-white border-white shadow-md"
                  : "bg-white text-[#26201B] border-terracotta-200"
              }`}
            >
              <span className="text-sm font-bold uppercase tracking-wider">
                {breathActive ? breathPhase : "Ready"}
              </span>
              <span className="text-2xl font-display font-bold tabular-nums">
                {breathActive ? `${breathSec}s` : "4-4-4"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {INNOVATIVE_IDEAS.map((idea) => (
              <div
                key={idea.id}
                className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-saffron-100 text-saffron-600">
                      {idea.badge}
                    </span>
                    <h3 className="font-display text-lg font-bold text-[#26201B] mt-2 flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-saffron-500 shrink-0" />
                      {idea.title}
                    </h3>
                  </div>
                  <button
                    onClick={() =>
                      onSpeakText(
                        `${idea.title}. ${idea.summary}. ${idea.steps.join(". ")}`,
                        language
                      )
                    }
                    className="p-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-[#4A3E35]"
                    title="Listen to playbook"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#6E6054]">{idea.summary}</p>

                <ul className="space-y-2 pt-1">
                  {idea.steps.map((step, i) => {
                    const key = `${idea.id}-${i}`;
                    const done = !!checkedSteps[key];
                    return (
                      <li key={key}>
                        <button
                          onClick={() => toggleStep(key)}
                          className={`w-full text-left text-xs p-2.5 rounded-xl border flex items-start gap-2.5 transition ${
                            done
                              ? "bg-sage-50 border-sage-200 text-sage-800 line-through"
                              : "bg-cream-50/70 border-[#EFE3D2] text-[#2E2620] hover:border-terracotta-300"
                          }`}
                        >
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              done ? "text-sage-600" : "text-[#C9B79C]"
                            }`}
                          />
                          <span>{step}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
