"use client";

import {
  Award,
  BookOpen,
  Calculator,
  Camera,
  Sparkles,
  Star,
  Volume2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { KIDS_LESSONS_PRESETS } from "@/lib/defaultData";
import { fileToCompactDataUrl } from "@/lib/imageResize";
import { playSuccessPop } from "@/lib/sound";
import { KidsLessonCard, LanguageCode } from "@/lib/types";

interface KidsStudioProps {
  language: LanguageCode;
  stars: number;
  onAwardStar: () => void;
  onSpeakText: (text: string, lang: LanguageCode) => void;
  onAskAiForLesson: (prompt: string) => void;
  onScanHomeworkPhoto: (imageDataUrl: string) => void;
}

export function KidsStudio({
  language,
  stars,
  onAwardStar,
  onSpeakText,
  onAskAiForLesson,
  onScanHomeworkPhoto,
}: KidsStudioProps) {
  const hwPhotoRef = useRef<HTMLInputElement>(null);
  const [ageGroup, setAgeGroup] = useState<"3-5" | "6-8" | "9-12">("6-8");
  const [topicInput, setTopicInput] = useState("");
  const [selectedLesson, setSelectedLesson] = useState<KidsLessonCard>(
    KIDS_LESSONS_PRESETS[0]
  );
  const [pickedOption, setPickedOption] = useState<number | null>(null);

  // Interactive Math Practice Flashcard
  const [mathTable, setMathTable] = useState(4);
  const [mathMultiplier, setMathMultiplier] = useState(3);
  const [mathFeedback, setMathFeedback] = useState<string | null>(null);

  const mathChoices = useMemo(() => {
    const correct = mathTable * mathMultiplier;
    const set = new Set<number>([correct, correct + mathTable, Math.max(2, correct - 2)]);
    return Array.from(set).sort((a, b) => a - b);
  }, [mathTable, mathMultiplier]);

  const nextMathQuestion = () => {
    setMathMultiplier(((mathMultiplier + 2) % 9) + 2);
    setMathFeedback(null);
  };

  return (
    <div className="space-y-5">
      {/* Header Banner with Star Jar */}
      <div className="bg-gradient-to-r from-sage-600 to-sage-700 text-white rounded-3xl p-5 md:p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-sage-100">
            Kids Learning & Teaching Companion
          </p>
          <h2 className="font-display text-2xl font-bold">
            Joyful Homework, Stories & Quizzes
          </h2>
          <p className="text-sm text-sage-100 max-w-xl">
            Turn tough school concepts into kitchen-table stories, read aloud in your
            family&apos;s language, and reward kids with Stars!
          </p>
        </div>

        <div className="bg-white/15 backdrop-blur-sm border border-white/20 rounded-2xl px-5 py-3 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-saffron-400 text-[#26201B]">
            <Star className="w-6 h-6 fill-current" />
          </div>
          <div>
            <p className="text-xs text-sage-100 font-semibold">Family Star Jar</p>
            <p className="text-2xl font-extrabold tabular-nums">{stars} Stars</p>
          </div>
        </div>
      </div>

      {/* Age group + AI Topic Simplifier */}
      <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#5C4E43]">Child&apos;s Age:</span>
            {(["3-5", "6-8", "9-12"] as const).map((age) => (
              <button
                key={age}
                onClick={() => setAgeGroup(age)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  ageGroup === age
                    ? "bg-sage-600 text-white"
                    : "bg-cream-100 text-[#4A3E35] hover:bg-cream-200"
                }`}
              >
                {age} yrs
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["Photosynthesis", "Fractions", "Solar System", "Good Manners"].map(
              (quick) => (
                <button
                  key={quick}
                  onClick={() =>
                    onAskAiForLesson(
                      `Explain "${quick}" simply for a ${ageGroup} year old child using a short fun story, a parent teaching tip, and a 3-option quiz.`
                    )
                  }
                  className="text-xs px-3 py-1.5 rounded-full bg-sage-50 hover:bg-sage-100 text-sage-700 font-semibold border border-sage-200 transition"
                >
                  + {quick}
                </button>
              )
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!topicInput.trim()) return;
            onAskAiForLesson(
              `Help me teach "${topicInput.trim()}" to my ${ageGroup} year old child with a simple everyday analogy, parent tip, and a fun quiz.`
            );
            setTopicInput("");
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder="Type any homework topic (e.g., water cycle, nouns, honesty story, multiplication)..."
            className="flex-1 min-w-0 bg-cream-50 border border-[#E2D2BD] rounded-2xl px-4 py-3 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-sage-500/40"
          />
          <input
            ref={hwPhotoRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              try {
                const url = await fileToCompactDataUrl(file);
                onScanHomeworkPhoto(url);
              } catch {
                // ignore
              }
            }}
          />
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => hwPhotoRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-terracotta-500 hover:bg-terracotta-600 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <Camera className="w-4 h-4" /> Snap Homework
            </button>
            <button
              type="submit"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-sage-600 hover:bg-sage-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition"
            >
              <Sparkles className="w-4 h-4" /> Explain Simply
            </button>
          </div>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Story & Quiz Card */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-[#E8DAC6] p-5 md:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap gap-2">
            {KIDS_LESSONS_PRESETS.map((lesson) => (
              <button
                key={lesson.title}
                onClick={() => {
                  setSelectedLesson(lesson);
                  setPickedOption(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                  selectedLesson.title === lesson.title
                    ? "bg-sage-600 text-white border-sage-600"
                    : "bg-cream-50 text-[#4A3E35] border-[#E6D7C3] hover:bg-cream-100"
                }`}
              >
                {lesson.subject} ({lesson.ageGroup})
              </button>
            ))}
          </div>

          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-xl font-bold text-[#26201B] flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-sage-600 shrink-0" />
                {selectedLesson.title}
              </h3>
              <p className="text-xs text-[#6E6054] mt-0.5">
                Age {selectedLesson.ageGroup} • {selectedLesson.subject}
              </p>
            </div>
            <button
              onClick={() =>
                onSpeakText(
                  `${selectedLesson.title}. ${selectedLesson.storyOrExplanation}`,
                  language
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sage-50 hover:bg-sage-100 text-sage-700 text-xs font-bold shrink-0 transition"
            >
              <Volume2 className="w-4 h-4" /> Read Aloud
            </button>
          </div>

          <div className="bg-sage-50/70 border border-sage-100 rounded-2xl p-4 text-sm md:text-base text-[#26201B] leading-relaxed">
            {selectedLesson.storyOrExplanation}
          </div>

          <div className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-3.5 text-xs text-[#4A3E35]">
            <span className="font-bold text-terracotta-600">Activity Tip for Mom: </span>
            {selectedLesson.parentTip}
          </div>

          {selectedLesson.quizQuestion && (
            <div className="bg-saffron-50 border border-saffron-100 rounded-2xl p-4 space-y-3">
              <p className="text-sm font-bold text-[#4A3918] flex items-center gap-1.5">
                <Award className="w-4 h-4 text-saffron-600" />
                {selectedLesson.quizQuestion.question}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {selectedLesson.quizQuestion.options.map((opt, idx) => {
                  const isCorrect = idx === selectedLesson.quizQuestion!.correctIndex;
                  const isPicked = pickedOption === idx;
                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (pickedOption !== null) return;
                        setPickedOption(idx);
                        if (isCorrect) {
                          playSuccessPop();
                          onAwardStar();
                        }
                      }}
                      className={`px-3 py-2.5 rounded-xl border text-xs font-bold text-left transition ${
                        pickedOption === null
                          ? "bg-white border-[#E7D8B6] hover:border-saffron-500"
                          : isCorrect
                          ? "bg-sage-600 text-white border-sage-600"
                          : isPicked
                          ? "bg-red-100 text-red-700 border-red-300"
                          : "bg-white/60 text-[#7A6B5D] border-[#E7D8B6]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {pickedOption !== null && (
                <p className="text-xs font-bold text-sage-700">
                  {pickedOption === selectedLesson.quizQuestion.correctIndex
                    ? `${selectedLesson.quizQuestion.encouragement} (+1 Star added to jar!)`
                    : "Nice try! Review the green answer together and try another lesson."}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Interactive Multiplication & Mental Math Flashcard */}
        <div className="bg-white rounded-3xl border border-[#E8DAC6] p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-saffron-100 text-saffron-600">
                <Calculator className="w-4 h-4" />
              </span>
              <div>
                <h3 className="font-bold text-sm text-[#26201B]">
                  2-Min Math Flashcards
                </h3>
                <p className="text-xs text-[#6E6054]">Practice tables with stars</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1">
              {[2, 3, 4, 5, 6, 7, 8, 9, 12].map((num) => (
                <button
                  key={num}
                  onClick={() => {
                    setMathTable(num);
                    setMathFeedback(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                    mathTable === num
                      ? "bg-terracotta-500 text-white"
                      : "bg-cream-100 text-[#5C4E43]"
                  }`}
                >
                  {num}x
                </button>
              ))}
            </div>

            <div className="bg-cream-50 border border-[#EDE0CE] rounded-2xl p-5 text-center space-y-4">
              <p className="text-3xl font-display font-bold text-[#26201B]">
                {mathTable} × {mathMultiplier} = ?
              </p>

              <div className="grid grid-cols-3 gap-2">
                {mathChoices.map((choice) => (
                  <button
                    key={choice}
                    onClick={() => {
                      if (choice === mathTable * mathMultiplier) {
                        playSuccessPop();
                        onAwardStar();
                        setMathFeedback("Correct! +1 Star!");
                        setTimeout(nextMathQuestion, 900);
                      } else {
                        setMathFeedback("Try again!");
                      }
                    }}
                    className="py-2.5 rounded-xl bg-white border border-[#E2D2BD] hover:border-terracotta-500 font-bold text-sm text-[#26201B] transition"
                  >
                    {choice}
                  </button>
                ))}
              </div>

              {mathFeedback && (
                <p
                  className={`text-xs font-bold ${
                    mathFeedback.includes("Correct")
                      ? "text-sage-600"
                      : "text-terracotta-600"
                  }`}
                >
                  {mathFeedback}
                </p>
              )}
            </div>
          </div>

          <button
            onClick={() =>
              onSpeakText(
                `What is ${mathTable} times ${mathMultiplier}?`,
                language
              )
            }
            className="w-full py-2.5 rounded-xl bg-cream-100 hover:bg-cream-200 text-xs font-semibold text-[#4A3E35] inline-flex items-center justify-center gap-1.5 transition"
          >
            <Volume2 className="w-3.5 h-3.5" /> Ask Question Aloud
          </button>
        </div>
      </div>
    </div>
  );
}
