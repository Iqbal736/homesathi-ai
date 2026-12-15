import { NextRequest, NextResponse } from "next/server";
import { getLanguageOption } from "@/lib/languages";
import { LanguageCode } from "@/lib/types";

export async function GET() {
  return NextResponse.json({
    groqConfigured: Boolean(process.env.GROQ_API_KEY),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
  });
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const language = (formData.get("language") as LanguageCode) || "en-IN";
    const customApiKey = ((formData.get("customApiKey") as string) || "").trim();
    const preferredProvider =
      ((formData.get("preferredProvider") as string) || "auto").trim();

    if (!audioFile) {
      return NextResponse.json({ error: "No audio received" }, { status: 400 });
    }

    const langMeta = getLanguageOption(language);

    const groqKey = customApiKey.startsWith("gsk_")
      ? customApiKey
      : preferredProvider === "groq" && customApiKey
      ? customApiKey
      : process.env.GROQ_API_KEY;

    const geminiKey =
      customApiKey &&
      !customApiKey.startsWith("gsk_") &&
      !customApiKey.startsWith("sk-")
        ? customApiKey
        : process.env.GEMINI_API_KEY;

    const openaiKey = customApiKey.startsWith("sk-")
      ? customApiKey
      : process.env.OPENAI_API_KEY;

    // 1. Prioritize Groq Whisper (whisper-large-v3-turbo) for ultra-fast multilingual voice
    if (groqKey) {
      const whisperPrompts: Partial<Record<LanguageCode, string>> = {
        "hi-IN": "नमस्ते, कृपया इसे स्पष्ट हिन्दी देवनागरी लिपि में लिखें।",
        "mr-IN": "नमस्कार, कृपया स्पष्ट मराठी देवनागरी लिपीत लिहा.",
        "bn-IN": "নমস্কার, দয়া করে স্পষ্ট বাংলায় লিখুন।",
        "ta-IN": "வணக்கம், தெளிவான தமிழில் எழுதவும்.",
        "te-IN": "నమస్కారం, స్పష్టమైన తెలుగులో రాయండి.",
        "gu-IN": "નમસ્તે, કૃપા કરીને ગુજરાતીમાં સ્પષ્ટ લખો.",
        "ar-SA": "مرحباً، يرجى الكتابة باللغة العربية الفصحى.",
      };
      const whisperForm = new FormData();
      whisperForm.append("file", audioFile, "voice.webm");
      whisperForm.append("model", "whisper-large-v3-turbo");
      whisperForm.append("language", language.split("-")[0]);
      if (whisperPrompts[language]) {
        whisperForm.append("prompt", whisperPrompts[language]!);
      }

      const res = await fetch(
        "https://api.groq.com/openai/v1/audio/transcriptions",
        {
          method: "POST",
          headers: { Authorization: `Bearer ${groqKey}` },
          body: whisperForm,
        }
      );

      if (res.ok) {
        const data = await res.json();
        if (data?.text) {
          return NextResponse.json({
            transcript: data.text.trim(),
            provider: "groq-whisper",
          });
        }
      } else {
        const errText = await res.text().catch(() => "");
        return NextResponse.json(
          {
            error: "GROQ_ERROR",
            message: `Groq Whisper returned ${res.status}. Check that your Groq API key (gsk_...) is valid.${
              errText ? "" : ""
            }`,
          },
          { status: 400 }
        );
      }
    }

    // 2. Gemini native multimodal audio transcription
    if (geminiKey) {
      const arrayBuf = await audioFile.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuf).toString("base64");
      const mimeType = audioFile.type || "audio/webm";

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `Transcribe this spoken audio accurately in ${langMeta.name} (${langMeta.nativeName}, code ${langMeta.code}). Output ONLY the transcribed words with no extra commentary.`,
                  },
                  {
                    inline_data: {
                      mime_type: mimeType,
                      data: base64Audio,
                    },
                  },
                ],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const transcript =
          data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        if (transcript) {
          return NextResponse.json({ transcript, provider: "gemini" });
        }
      }
    }

    // 3. OpenAI Whisper
    if (openaiKey) {
      const whisperForm = new FormData();
      whisperForm.append("file", audioFile, "voice.webm");
      whisperForm.append("model", "whisper-1");
      whisperForm.append("language", language.split("-")[0]);

      const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${openaiKey}` },
        body: whisperForm,
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.text) {
          return NextResponse.json({
            transcript: data.text.trim(),
            provider: "openai-whisper",
          });
        }
      }
    }

    return NextResponse.json(
      {
        error: "NO_STT_KEY",
        message:
          "Please paste your free Groq API key (gsk_...) in Settings or set GROQ_API_KEY in .env.local to use Groq Whisper voice.",
      },
      { status: 422 }
    );
  } catch (error) {
    console.error("Transcribe error:", error);
    return NextResponse.json(
      { error: "Transcription failed" },
      { status: 500 }
    );
  }
}
