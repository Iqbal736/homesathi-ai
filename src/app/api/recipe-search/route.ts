import { NextRequest, NextResponse } from "next/server";
import { lookupRecipeFromWebAndYouTube } from "@/lib/recipeLookup";
import { LanguageCode } from "@/lib/types";

interface SearchRequest {
  query: string;
  language?: LanguageCode;
  videoId?: string;
  customApiKey?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SearchRequest;
    const query = body.query?.trim();
    if (!query) {
      return NextResponse.json(
        { error: "Search query required" },
        { status: 400 }
      );
    }

    const result = await lookupRecipeFromWebAndYouTube({
      query,
      language: body.language || "en-IN",
      videoId: body.videoId,
      customApiKey: body.customApiKey,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Recipe search error:", error);
    return NextResponse.json(
      { error: "Unable to search recipes right now." },
      { status: 500 }
    );
  }
}
