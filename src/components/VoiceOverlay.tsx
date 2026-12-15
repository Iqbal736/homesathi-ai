"use client";

import { Mic, MicOff, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { getLanguageOption, SUPPORTED_LANGUAGES } from "@/lib/languages";
import { LanguageCode } from "@/lib/types";

interface VoiceOverlayProps {
  open: boolean;
  onClose: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  isListening: boolean;
  isTranscribing: boolean;
  isSpeaking: boolean;
  isLoadingReply: boolean;
  interimText: string;
  lastReply: string;
  voiceError: string | null;
  continuousMode: boolean;
  onToggleContinuous: () => void;
  onStartListen: () => void;
  onStopListen: () => void;
  onStopSpeak: () => void;
  onTestSpeak: (text: string, lang: LanguageCode) => void;
  onQuickPrompt: (prompt: string) => void;
}

export function VoiceOverlay({
  open,
  onClose,
  language,
  onChangeLanguage,
  isListening,
  isTranscribing,
  isSpeaking,
  isLoadingReply,
  interimText,
  lastReply,
  voiceError,
  continuousMode,
  onToggleContinuous,
  onStartListen,
  onStopListen,
  onStopSpeak,
  onTestSpeak,
  onQuickPrompt,
}: VoiceOverlayProps) {
  if (!open) return null;

  const langMeta = getLanguageOption(language);

  return (
    <div className="fixed inset-0 z-50 bg-[#231B15]/80 backdrop-blur-md flex items-center justify-center p-4">
      <div
        className="bg-cream-50 w-full max-w-lg rounded-3xl border border-[#E8DAC6] shadow-2xl overflow-hidden flex flex-col"
        dir={langMeta.rtl ? "rtl" : "ltr"}
      >
        {/* Top bar */}
        <div className="px-5 py-4 bg-cream-100 border-b border-[#EDE0CE] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-terracotta-500 text-white">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h3 className="font-bold text-sm text-[#26201B]">
                Hands-Free Multilingual Voice
              </h3>
              <p className="text-xs text-[#736458]">
                Speak naturally in {langMeta.nativeName} ({langMeta.name})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-black/5 text-[#5D4F44] transition"
            aria-label="Close voice mode"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language Quick Selector */}
        <div className="px-5 pt-3 pb-2 flex gap-1.5 overflow-x-auto border-b border-[#F2E8D9]">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = lang.code === language;
            return (
              <button
                key={lang.code}
                onClick={() => onChangeLanguage(lang.code)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                  active
                    ? "bg-terracotta-500 text-white shadow-sm"
                    : "bg-white border border-[#E6D7C3] text-[#5C4E43] hover:bg-cream-100"
                }`}
              >
                {lang.nativeName}
              </button>
            );
          })}
        </div>

        {/* Main Voice Orb */}
        <div className="p-6 flex flex-col items-center text-center gap-5">
          <div className="relative flex items-center justify-center my-2">
            {(isListening || isSpeaking) && (
              <>
                <span
                  className={`absolute w-32 h-32 rounded-full animate-pulse-ring ${
                    isListening ? "bg-terracotta-500/30" : "bg-sage-500/30"
                  }`}
                />
                <span
                  className={`absolute w-24 h-24 rounded-full animate-ping opacity-20 ${
                    isListening ? "bg-terracotta-500" : "bg-sage-500"
                  }`}
                />
              </>
            )}

            <button
              onClick={() => {
                if (isListening) onStopListen();
                else if (isSpeaking) onStopSpeak();
                else onStartListen();
              }}
              className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center text-white shadow-xl transition-transform active:scale-95 ${
                isListening
                  ? "bg-terracotta-600 ring-4 ring-terracotta-100"
                  : isSpeaking
                  ? "bg-sage-600 ring-4 ring-sage-100"
                  : "bg-terracotta-500 hover:bg-terracotta-600"
              }`}
              aria-label={isListening ? "Stop listening" : "Start speaking"}
            >
              {isListening ? (
                <MicOff className="w-9 h-9" />
              ) : isSpeaking ? (
                <Volume2 className="w-9 h-9" />
              ) : (
                <Mic className="w-9 h-9" />
              )}
            </button>
          </div>

          <div className="space-y-2 max-w-md min-h-[72px]">
            <p className="text-xs font-bold uppercase tracking-wider text-terracotta-600">
              {isListening
                ? `Listening in ${langMeta.nativeName}...`
                : isTranscribing
                ? "Transcribing your voice..."
                : isLoadingReply
                ? "Thinking..."
                : isSpeaking
                ? "Speaking reply (tap circle to stop)"
                : "Tap mic & speak"}
            </p>

            {interimText ? (
              <p className="text-base font-medium text-[#26201B] bg-white px-4 py-2.5 rounded-2xl border border-[#E8DAC6]">
                “{interimText}”
              </p>
            ) : lastReply ? (
              <p className="text-sm text-[#4A3E35] bg-white px-4 py-2.5 rounded-2xl border border-[#E8DAC6] line-clamp-4 whitespace-pre-wrap">
                {lastReply.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n")}
              </p>
            ) : (
              <p className="text-sm text-[#6E6054]">{langMeta.greeting}</p>
            )}

            {voiceError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-left">
                {voiceError}
              </p>
            )}
          </div>

          {/* Continuous kitchen mode toggle */}
          <div className="flex items-center justify-between w-full bg-cream-100 border border-[#E8DAC6] rounded-2xl px-4 py-2.5">
            <div className="text-left">
              <p className="text-xs font-bold text-[#26201B]">
                Continuous Kitchen Hands-Free
              </p>
              <p className="text-[11px] text-[#6E6054]">
                Auto-listen again after AI finishes speaking
              </p>
            </div>
            <button
              onClick={onToggleContinuous}
              className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                continuousMode
                  ? "bg-sage-600 text-white"
                  : "bg-white border border-[#D8C8B4] text-[#5C4E43]"
              }`}
            >
              {continuousMode ? "ON" : "OFF"}
            </button>
          </div>

          {/* One-tap quick voice phrases */}
          <div className="w-full text-left">
            <p className="text-[11px] font-semibold text-[#7A6B5D] mb-2">
              Try asking in {langMeta.nativeName}:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {langMeta.quickPrompts.map((qp) => (
                <button
                  key={qp.label}
                  onClick={() => onQuickPrompt(qp.prompt)}
                  className="text-xs px-3 py-1.5 rounded-xl bg-white border border-[#E6D7C3] hover:border-terracotta-500 hover:bg-terracotta-50 text-[#3F352D] transition"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isSpeaking ? (
              <button
                onClick={onStopSpeak}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E6054] hover:text-[#26201B]"
              >
                <VolumeX className="w-4 h-4" /> Mute Voice
              </button>
            ) : (
              <button
                onClick={() => onTestSpeak(langMeta.greeting, language)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-700 hover:text-sage-800"
              >
                <Volume2 className="w-4 h-4" /> Hear {langMeta.nativeName} Greeting
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
