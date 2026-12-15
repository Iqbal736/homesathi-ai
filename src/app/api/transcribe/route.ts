import { NextRequest, NextResponse } from "next/server";
import { getConfiguredEndpoints } from "@/lib/aiLoadBalancer";
import { getLanguageOption } from "@/lib/languages";
import { LanguageCode } from "@/lib/types";

export async function GET() {
  const endpoints = getConfiguredEndpoints();
  return NextResponse.json({
    groqConfigured: endpoints.some((e) => e.provider === "groq"),
    geminiConfigured: endpoints.some((e) => e.provider === "gemini"),
    openaiConfigured: endpoints.some((e) => e.provider === "openai"),
  });
}

function getFileExtFromMime(mime?: string): string {
  const m = (mime || "").toLowerCase();
  if (m.includes("mp4") || m.includes("m4a") || m.includes("aac")) return "mp4";
  if (m.includes("ogg")) return "ogg";
  if (m.includes("wav")) return "wav";
  if (m.includes("mpeg") || m.includes("mp3")) return "mp3";
  return "webm";
}

function isNoiseHallucination(text: string): boolean {
  const cleaned = text.trim().toLowerCase().replace(/[.!?।,]+/g, "");
  if (!cleaned) return true;
  const knownSilenceArtifacts = new Set([
    "thank you",
    "thanks for watching",
    "thank you for watching",
    "bye",
    "you",
    "subtitles by",
    "amara org",
  ]);
  return knownSilenceArtifacts.has(cleaned);
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const audioFile = formData.get("audio") as File | null;
    const language = (formData.get("language") as LanguageCode) || "en-IN";
    const customApiKey = ((formData.get("customApiKey") as string) || "").trim();

    if (!audioFile) {
      return NextResponse.json({ error: "No audio received" }, { status: 400 });
    }

    const langMeta = getLanguageOption(language);
    const allEndpoints = getConfiguredEndpoints(customApiKey);
    const groqKeys = Array.from(
      new Set(allEndpoints.filter((e) => e.provider === "groq").map((e) => e.apiKey))
    );
    const geminiKey = allEndpoints.find((e) => e.provider === "gemini")?.apiKey;
    const openaiKey = allEndpoints.find((e) => e.provider === "openai")?.apiKey;

    const ext = getFileExtFromMime(audioFile.type);
    const uploadFilename = audioFile.name && audioFile.name.includes(".")
      ? audioFile.name
      : `voice.${ext}`;

    // 1. Prioritize Groq Whisper (whisper-large-v3 for highest Indian/multilingual accuracy, turbo fallback)
    for (const groqKey of groqKeys) {
      // Natural vocabulary context hints (NOT instructions) so Whisper stays accurate on Indian home/food words
      const vocabHints: Partial<Record<LanguageCode, string>> = {
        "en-IN": "HomeSathi, roti, dal, paneer, tiffin, paratha, biryani, masala, kids homework, routine.",
        "hi-IN": "नमस्ते, आज का खाना, रोटी, दाल, पनीर, टिफिन, बच्चों की पढ़ाई, होमवर्क, रूटीन।",
        "mr-IN": "नमस्कार, स्वयंपाक, मुलांचा अभ्यास, डबा, भाजी, पोळी, दिनचर्या.",
        "bn-IN": "নমস্কার, রান্না, বাচ্চাদের পড়াশোনা, টিফিন, ভাত, ডাল, রুটিন।",
        "ta-IN": "வணக்கம், சமையல், குழந்தைகள் படிப்பு, டிபன், சாதம், ரசம்.",
        "te-IN": "నమస్కారం, వంట, పిల్లల చదువు, టిఫిన్, అన్నం, పప్పు.",
        "gu-IN": "નમસ્તે, રસોઈ, બાળકોનો અભ્યાસ, ટિફિન, રોટલી, દાળ.",
        "ar-SA": "مرحباً، الطبخ، روتين المنزل، واجبات الأطفال، وصفة طعام.",
      };

      for (const model of ["whisper-large-v3", "whisper-large-v3-turbo"]) {
        const whisperForm = new FormData();
        whisperForm.append("file", audioFile, uploadFilename);
        whisperForm.append("model", model);
        whisperForm.append("language", language.split("-")[0]);
        whisperForm.append("temperature", "0");
        if (vocabHints[language]) {
          whisperForm.append("prompt", vocabHints[language]!);
        }

        const res = await fetch(
          "https://api.groq.com/openai/v1/audio/transcriptions",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${groqKey}` },
            body: whisperForm,
            signal: AbortSignal.timeout(15000),
          }
        );

        if (res.ok) {
          const data = await res.json();
          const text = (data?.text || "").trim();
          if (text && !isNoiseHallucination(text)) {
            return NextResponse.json({
              transcript: text,
              provider: `groq-${model}`,
            });
          }
          return NextResponse.json(
            {
              error: "NO_SPEECH",
              message: "Didn't catch clear speech — tap Mic and speak closer to your phone.",
            },
            { status: 422 }
          );
        }
      }
    }

    // 2. Gemini native multimodal audio transcription
    if (geminiKey) {
      const arrayBuf = await audioFile.arrayBuffer();
      const base64Audio = Buffer.from(arrayBuf).toString("base64");
      const mimeType = audioFile.type || `audio/${ext}`;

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
      whisperForm.append("file", audioFile, uploadFilename);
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
          "Please paste your free Groq API key (gsk_...) in Settings or set GROQ_API_KEY in Vercel to use Groq Whisper voice.",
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
