import { NextRequest, NextResponse } from "next/server";
import { getShortLang } from "@/lib/translate";
import { LanguageCode } from "@/lib/types";

export async function GET(req: NextRequest) {
  try {
    const text = req.nextUrl.searchParams.get("text")?.trim() || "";
    const lang = (req.nextUrl.searchParams.get("lang") as LanguageCode) || "hi-IN";
    if (!text) {
      return NextResponse.json({ error: "text is required" }, { status: 400 });
    }

    const tl = getShortLang(lang);
    // Google TTS accepts up to ~200 chars per request cleanly
    const chunk = text.slice(0, 195);
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(
      tl
    )}&client=tw-ob&q=${encodeURIComponent(chunk)}`;

    const res = await fetch(ttsUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        Referer: "https://translate.google.com/",
      },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `TTS upstream error ${res.status}` },
        { status: 502 }
      );
    }

    const audioBuffer = await res.arrayBuffer();
    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (error) {
    console.error("TTS route error:", error);
    return NextResponse.json({ error: "TTS failed" }, { status: 500 });
  }
}
