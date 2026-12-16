"use client";

import {
  BookOpen,
  BookOpenText,
  CalendarPlus,
  Camera,
  CheckCircle2,
  ChefHat,
  Mic,
  MicOff,
  Send,
  ShoppingBasket,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fileToCompactDataUrl } from "@/lib/imageResize";
import { getLanguageOption } from "@/lib/languages";
import { playSuccessPop } from "@/lib/sound";
import {
  ChatMessage,
  GroceryCategory,
  LanguageCode,
  RecipeData,
  RoutineSuggestion,
} from "@/lib/types";

interface ChatStudioProps {
  messages: ChatMessage[];
  language: LanguageCode;
  aiMode?: string;
  autoSpeakReplies: boolean;
  onToggleAutoSpeak: () => void;
  isLoading: boolean;
  isListening: boolean;
  isTranscribing: boolean;
  isSpeaking: boolean;
  interimText: string;
  voiceError: string | null;
  onClearVoiceError: () => void;
  onSend: (text: string) => void;
  onSendPhoto: (
    imageDataUrl: string,
    mode: "fridge" | "homework" | "general",
    caption?: string
  ) => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onStopSpeaking: () => void;
  onOpenVoiceOverlay: () => void;
  onOpenRecipeInCookMode: (recipe: RecipeData) => void;
  onOpenRecipeSummary?: (recipe: RecipeData) => void;
  onAddGroceries: (
    items: { name: string; quantity: string; category: GroceryCategory }[]
  ) => void;
  onAddRoutines: (items: RoutineSuggestion[]) => void;
  onAwardStar: () => void;
}

export function ChatStudio({
  messages,
  language,
  aiMode,
  autoSpeakReplies,
  onToggleAutoSpeak,
  isLoading,
  isListening,
  isTranscribing,
  isSpeaking,
  interimText,
  voiceError,
  onClearVoiceError,
  onSend,
  onSendPhoto,
  onStartListening,
  onStopListening,
  onSpeakText,
  onStopSpeaking,
  onOpenVoiceOverlay,
  onOpenRecipeInCookMode,
  onOpenRecipeSummary,
  onAddGroceries,
  onAddRoutines,
  onAwardStar,
}: ChatStudioProps) {
  const [input, setInput] = useState("");
  const [answeredQuizzes, setAnsweredQuizzes] = useState<Record<string, number>>({});
  const [savedActions, setSavedActions] = useState<Record<string, boolean>>({});
  const endRef = useRef<HTMLDivElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  const langMeta = getLanguageOption(language);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;
    setInput("");
    onSend(text);
  };

  return (
    <div
      className="flex flex-col h-[calc(100dvh-10.25rem)] md:h-[calc(100vh-8.5rem)] bg-white rounded-2xl sm:rounded-3xl border border-[#E8DAC6] shadow-sm overflow-hidden"
      dir={langMeta.rtl ? "rtl" : "ltr"}
    >
      {/* Chat Header */}
      <div className="px-3.5 sm:px-5 py-3 bg-cream-100 border-b border-[#EDE0CE] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-terracotta-500 text-white flex items-center justify-center shadow-sm shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-bold text-xs sm:text-sm text-[#26201B] truncate">
              HomeSathi Smart Assistant
            </h2>
            <p className="text-[11px] sm:text-xs text-[#6E6054] truncate">
              <span className="font-semibold text-terracotta-600">
                {langMeta.nativeName}
              </span>
              {aiMode && (
                <span className="ml-1.5 px-1.5 sm:px-2 py-0.5 rounded-full bg-white border border-[#E2D2BD] text-[10px] font-bold text-[#4A3E35]">
                  {aiMode === "groq" || aiMode === "groq-ai"
                    ? "Groq AI"
                    : aiMode === "gemini" || aiMode === "gemini-ai"
                    ? "Gemini AI"
                    : aiMode === "openai"
                    ? "OpenAI"
                    : "Web & Smart"}
                </span>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onToggleAutoSpeak}
            className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border transition ${
              autoSpeakReplies
                ? "bg-sage-600 text-white border-sage-600"
                : "bg-white text-[#5C4E43] border-[#E2D2BD] hover:bg-cream-50"
            }`}
            title="Automatically speak AI replies"
          >
            {autoSpeakReplies ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <VolumeX className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">Auto-Speak:</span>{" "}
            {autoSpeakReplies ? "ON" : "OFF"}
          </button>

          <button
            onClick={onOpenVoiceOverlay}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-[11px] sm:text-xs font-semibold shadow-sm transition"
          >
            <Mic className="w-3.5 h-3.5" />
            <span className="sm:hidden">Voice</span>
            <span className="hidden sm:inline">Hands-Free Voice Mode</span>
          </button>
        </div>
      </div>

      {/* Quick Prompts Ribbon */}
      <div className="px-3 sm:px-4 py-2 bg-cream-50 border-b border-[#F2E8D9] flex gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
        {langMeta.quickPrompts.map((qp) => (
          <button
            key={qp.label}
            onClick={() => onSend(qp.prompt)}
            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-[#E6D7C3] hover:border-terracotta-500 hover:bg-terracotta-50 text-[#3F352D] transition"
          >
            {qp.label}
          </button>
        ))}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] md:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  isUser
                    ? "bg-terracotta-500 text-white rounded-br-sm"
                    : "bg-cream-100 text-[#26201B] border border-[#E8DAC6] rounded-bl-sm"
                }`}
              >
                {msg.imageUrl && (
                  <img
                    src={msg.imageUrl}
                    alt="Uploaded photo"
                    className="rounded-xl max-h-52 w-auto mb-2 object-cover border border-white/20"
                  />
                )}
                <p className="whitespace-pre-wrap">
                  {msg.content.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n")}
                </p>

                {!isUser && (
                  <div className="mt-2 flex items-center justify-between gap-3 pt-1.5 border-t border-[#E6D7C3]/70">
                    <span className="text-[11px] text-[#7A6B5D]">{msg.timestamp}</span>
                    <button
                      onClick={() =>
                        isSpeaking
                          ? onStopSpeaking()
                          : onSpeakText(msg.content, msg.language)
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta-600 hover:text-terracotta-700"
                    >
                      {isSpeaking ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" /> Listen
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Interactive Action Cards inside Chat */}
              {!isUser && msg.actionCard?.type === "recipe" && msg.actionCard.recipe && (
                <div className="mt-2 max-w-[92%] md:max-w-[78%] w-full bg-white rounded-2xl border border-[#E5D4BE] shadow-sm p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="p-2 rounded-xl bg-terracotta-50 text-terracotta-600">
                        <ChefHat className="w-4 h-4" />
                      </span>
                      <div>
                        <h4 className="font-bold text-sm text-[#26201B]">
                          {msg.actionCard.recipe.title}
                        </h4>
                        <p className="text-xs text-[#6E6054]">
                          {msg.actionCard.recipe.prepTime} • {msg.actionCard.recipe.servings} servings
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {msg.actionCard.recipe.ingredients.slice(0, 5).map((ing, i) => (
                      <span
                        key={i}
                        className="text-xs px-2.5 py-1 rounded-lg bg-cream-100 text-[#4A3E35]"
                      >
                        {ing.qty && ing.unit
                          ? `${ing.qty} ${ing.unit} ${ing.item}`
                          : ing.item}
                      </span>
                    ))}
                  </div>

                  {msg.actionCard.recipe.videoId && (
                    <a
                      href={`https://www.youtube.com/watch?v=${msg.actionCard.recipe.videoId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline"
                    >
                      Watch Tutorial on YouTube ({msg.actionCard.recipe.sourceName || "Video"}) →
                    </a>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    {onOpenRecipeSummary && (
                      <button
                        onClick={() => onOpenRecipeSummary(msg.actionCard!.recipe!)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-semibold transition"
                      >
                        <BookOpenText className="w-3.5 h-3.5" /> Open Recipe Summary
                      </button>
                    )}
                    <button
                      onClick={() => onOpenRecipeInCookMode(msg.actionCard!.recipe!)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-terracotta-700 border border-terracotta-200 text-xs font-semibold transition"
                    >
                      <ChefHat className="w-3.5 h-3.5" /> Start Voice Cook Mode
                    </button>
                    <button
                      onClick={() => {
                        onAddGroceries(
                          msg.actionCard!.recipe!.ingredients.map((ing) => ({
                            name: ing.item,
                            quantity: `${ing.qty} ${ing.unit}`,
                            category: ing.category,
                          }))
                        );
                        setSavedActions((prev) => ({ ...prev, [msg.id]: true }));
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage-50 hover:bg-sage-100 text-sage-700 border border-sage-200 text-xs font-semibold transition"
                    >
                      {savedActions[msg.id] ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Added to Grocery
                        </>
                      ) : (
                        <>
                          <ShoppingBasket className="w-3.5 h-3.5" /> Add Ingredients to Grocery
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {!isUser &&
                msg.actionCard?.type === "kids" &&
                msg.actionCard.kidsLesson && (
                  <div className="mt-2 max-w-[92%] md:max-w-[78%] w-full bg-white rounded-2xl border border-[#DCE6DF] shadow-sm p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="p-2 rounded-xl bg-sage-50 text-sage-600">
                          <BookOpen className="w-4 h-4" />
                        </span>
                        <div>
                          <h4 className="font-bold text-sm text-[#26201B]">
                            {msg.actionCard.kidsLesson.title}
                          </h4>
                          <p className="text-xs text-[#6E6054]">
                            Ages {msg.actionCard.kidsLesson.ageGroup} •{" "}
                            {msg.actionCard.kidsLesson.subject}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          onSpeakText(
                            `${msg.actionCard!.kidsLesson!.title}. ${
                              msg.actionCard!.kidsLesson!.storyOrExplanation
                            }`,
                            msg.language
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-sage-50 text-sage-700 text-xs font-semibold hover:bg-sage-100 inline-flex items-center gap-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" /> Read Story
                      </button>
                    </div>

                    <p className="text-sm text-[#3A3129] bg-sage-50/60 p-3 rounded-xl leading-relaxed">
                      {msg.actionCard.kidsLesson.storyOrExplanation}
                    </p>

                    <p className="text-xs text-[#5D4F44]">
                      <span className="font-bold text-sage-700">Mom&apos;s Tip: </span>
                      {msg.actionCard.kidsLesson.parentTip}
                    </p>

                    {(() => {
                      const quizList =
                        msg.actionCard.kidsLesson.quizQuestions &&
                        msg.actionCard.kidsLesson.quizQuestions.length > 0
                          ? msg.actionCard.kidsLesson.quizQuestions
                          : msg.actionCard.kidsLesson.quizQuestion
                          ? [msg.actionCard.kidsLesson.quizQuestion]
                          : [];

                      if (quizList.length === 0) return null;

                      const correctCount = quizList.reduce((acc, q, qIdx) => {
                        const key = `${msg.id}-${qIdx}`;
                        return answeredQuizzes[key] === q.correctIndex ? acc + 1 : acc;
                      }, 0);
                      const answeredCount = quizList.filter(
                        (_, qIdx) => answeredQuizzes[`${msg.id}-${qIdx}`] !== undefined
                      ).length;

                      return (
                        <div className="bg-saffron-50 border border-saffron-100 rounded-xl p-3 space-y-3">
                          <div className="flex items-center justify-between text-xs font-bold text-[#4A3918]">
                            <span>
                              Interactive Quiz ({quizList.length}{" "}
                              {quizList.length === 1 ? "Question" : "Questions"})
                            </span>
                            {answeredCount > 0 && (
                              <span className="text-sage-700">
                                Score: {correctCount}/{quizList.length}
                              </span>
                            )}
                          </div>

                          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                            {quizList.map((q, qIdx) => {
                              const quizKey = `${msg.id}-${qIdx}`;
                              const picked = answeredQuizzes[quizKey];
                              return (
                                <div
                                  key={quizKey}
                                  className="bg-white/70 border border-[#EDE0CE] rounded-xl p-2.5 space-y-2"
                                >
                                  <p className="text-xs font-bold text-[#4A3918]">
                                    {quizList.length > 1 ? `${qIdx + 1}. ` : ""}
                                    {q.question}
                                  </p>
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    {q.options.map((opt, idx) => {
                                      const isCorrect = idx === q.correctIndex;
                                      const isSelected = picked === idx;
                                      return (
                                        <button
                                          key={idx}
                                          onClick={() => {
                                            if (picked !== undefined) return;
                                            setAnsweredQuizzes((prev) => ({
                                              ...prev,
                                              [quizKey]: idx,
                                            }));
                                            if (isCorrect) {
                                              playSuccessPop();
                                              onAwardStar();
                                            }
                                          }}
                                          className={`text-xs font-semibold px-3 py-2 rounded-xl border text-left transition ${
                                            picked === undefined
                                              ? "bg-white border-[#E7D8B6] hover:border-saffron-500"
                                              : isCorrect
                                              ? "bg-sage-600 text-white border-sage-600"
                                              : isSelected
                                              ? "bg-red-100 text-red-700 border-red-300"
                                              : "bg-white/60 text-[#7A6B5D] border-[#E7D8B6]"
                                          }`}
                                        >
                                          {opt}
                                        </button>
                                      );
                                    })}
                                  </div>
                                  {picked !== undefined && (
                                    <p className="text-[11px] font-bold text-sage-700 flex items-center gap-1">
                                      <Star className="w-3.5 h-3.5 fill-saffron-400 text-saffron-500" />
                                      {picked === q.correctIndex
                                        ? `${q.encouragement} (+1 Star!)`
                                        : "Good try! Check the green answer."}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

              {!isUser &&
                msg.actionCard?.type === "routine" &&
                msg.actionCard.routines && (
                  <div className="mt-2 max-w-[92%] md:max-w-[78%] w-full bg-white rounded-2xl border border-[#E5D4BE] shadow-sm p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-[#26201B]">
                        Suggested Family Routine
                      </h4>
                      <button
                        onClick={() => {
                          onAddRoutines(msg.actionCard!.routines!);
                          setSavedActions((prev) => ({ ...prev, [msg.id]: true }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs font-semibold transition"
                      >
                        {savedActions[msg.id] ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Added to Routine
                          </>
                        ) : (
                          <>
                            <CalendarPlus className="w-3.5 h-3.5" /> Add All to My Day
                          </>
                        )}
                      </button>
                    </div>
                    <ul className="space-y-1.5">
                      {msg.actionCard.routines.map((r, i) => (
                        <li
                          key={i}
                          className="text-xs bg-cream-50 border border-[#EFE3D2] rounded-xl px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <span className="font-medium text-[#2E2620]">{r.title}</span>
                          <span className="shrink-0 text-[11px] font-semibold text-terracotta-600 uppercase">
                            {r.timeOfDay} • {r.durationMinutes}m
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

              {!isUser &&
                msg.actionCard?.type === "grocery" &&
                msg.actionCard.groceries && (
                  <div className="mt-2 max-w-[92%] md:max-w-[78%] w-full bg-white rounded-2xl border border-[#E5D4BE] shadow-sm p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-sm text-[#26201B]">
                        Detected Grocery Items
                      </h4>
                      <button
                        onClick={() => {
                          onAddGroceries(msg.actionCard!.groceries!);
                          setSavedActions((prev) => ({ ...prev, [msg.id]: true }));
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sage-600 hover:bg-sage-700 text-white text-xs font-semibold transition"
                      >
                        {savedActions[msg.id] ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Saved
                          </>
                        ) : (
                          <>
                            <ShoppingBasket className="w-3.5 h-3.5" /> Save to List
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {msg.actionCard.groceries.map((g, i) => (
                        <span
                          key={i}
                          className="text-xs px-2.5 py-1 rounded-lg bg-sage-50 text-sage-700 border border-sage-200"
                        >
                          {g.name} ({g.quantity})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start">
            <div className="bg-cream-100 border border-[#E8DAC6] rounded-2xl px-4 py-3 text-sm text-[#6E6054] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-terracotta-500 animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-terracotta-500 animate-bounce [animation-delay:0.15s]" />
              <span className="w-2 h-2 rounded-full bg-terracotta-500 animate-bounce [animation-delay:0.3s]" />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Live Voice Transcript / Error Banner */}
      {(isListening || isTranscribing) && (
        <div className="px-4 py-2 bg-terracotta-50 border-t border-terracotta-100 flex items-center justify-between text-xs text-terracotta-700">
          <span className="font-semibold flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-terracotta-600 animate-ping" />
            {isTranscribing
              ? interimText || `Transcribing your ${langMeta.nativeName} voice...`
              : `Listening (${langMeta.nativeName}): ${interimText || "Speak now..."}`}
          </span>
          {isListening && (
            <button onClick={onStopListening} className="font-bold underline">
              Done
            </button>
          )}
        </div>
      )}

      {voiceError && (
        <div className="px-4 py-2 bg-red-50 border-t border-red-200 flex items-center justify-between gap-2 text-xs text-red-700">
          <span>{voiceError}</span>
          <button
            onClick={onClearVoiceError}
            className="font-bold underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Input Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-2.5 sm:p-3 md:p-4 bg-cream-50 border-t border-[#EDE0CE] flex items-center gap-1.5 sm:gap-2"
      >
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const dataUrl = await fileToCompactDataUrl(file);
              const caption = input.trim();
              setInput("");
              onSendPhoto(dataUrl, "general", caption);
            } catch {
              // ignore invalid image
            }
          }}
        />

        <button
          type="button"
          onClick={() => photoInputRef.current?.click()}
          disabled={isLoading}
          className="p-2.5 sm:p-3 rounded-2xl bg-white border border-[#E2D2BD] text-sage-700 hover:bg-sage-50 disabled:opacity-40 transition shrink-0"
          title="Snap homework or fridge photo"
          aria-label="Upload or take photo"
        >
          <Camera className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={isListening ? onStopListening : onStartListening}
          className={`p-2.5 sm:p-3 rounded-2xl transition shrink-0 ${
            isListening
              ? "bg-terracotta-600 text-white animate-pulse"
              : "bg-white border border-[#E2D2BD] text-terracotta-600 hover:bg-terracotta-50"
          }`}
          title={`Speak in ${langMeta.nativeName}`}
          aria-label="Voice input"
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={langMeta.voicePromptPlaceholder}
          className="flex-1 min-w-0 bg-white border border-[#E2D2BD] rounded-2xl px-3.5 sm:px-4 py-2.5 sm:py-3 text-base sm:text-sm text-[#26201B] placeholder:text-[#9A8A7B] focus:outline-none focus:ring-2 focus:ring-terracotta-500/40"
        />

        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          className="p-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 disabled:opacity-40 text-white transition shrink-0"
          aria-label="Send message"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
