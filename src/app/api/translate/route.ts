import { NextRequest, NextResponse } from "next/server";
import { getShortLang, translateText } from "@/lib/translate";
import { LanguageCode } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      text: string;
      language?: LanguageCode;
    };
    const text = body.text?.trim() || "";
    const lang: LanguageCode = body.language || "en-IN";
    if (!text) {
      return NextResponse.json({ translated: "" });
    }
    if (getShortLang(lang) === "en") {
      return NextResponse.json({ translated: text });
    }
    const translated = await translateText(text, lang);
    return NextResponse.json({ translated });
  } catch {
    return NextResponse.json({ translated: "" }, { status: 500 });
  }
}
