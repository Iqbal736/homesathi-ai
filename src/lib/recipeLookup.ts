import { getLanguageOption } from "@/lib/languages";
import { getShortLang, translateArray, translateToEnglish } from "@/lib/translate";
import {
  GroceryCategory,
  LanguageCode,
  RecipeSearchResponse,
  RecipeStep,
  VideoSearchResult,
  WebRecipeSource,
} from "@/lib/types";

interface CaptionSegment {
  startSec: number;
  text: string;
}

interface ExtractedWebRecipe {
  title: string;
  summary?: string;
  prepTime: string;
  ingredients: string[];
  instructions: string[];
  sourceUrl: string;
  sourceName: string;
}

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function guessGroceryCategory(name: string): GroceryCategory {
  const lower = name.toLowerCase();
  if (/milk|paneer|curd|yogurt|butter|ghee|cream|cheese/.test(lower)) {
    return "Dairy";
  }
  if (
    /tomato|onion|potato|spinach|coriander|garlic|ginger|carrot|peas|chilli|lemon|capsicum|mint|cauliflower/.test(
      lower
    )
  ) {
    return "Produce";
  }
  if (/bread|pav|biscuit|bun/.test(lower)) {
    return "Snacks & Bakery";
  }
  return "Pantry & Spices";
}

function parseDurationToSeconds(durationStr?: string): number {
  if (!durationStr) return 420;
  const parts = durationStr.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return 420;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return 420;
}

async function searchYouTubeVideos(query: string): Promise<VideoSearchResult[]> {
  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${query} recipe cooking`
      )}`,
      {
        headers: { "User-Agent": USER_AGENT, "Accept-Language": "en-US,en;q=0.9" },
        signal: AbortSignal.timeout(5500),
      }
    );
    if (!res.ok) return [];
    const html = await res.text();
    const match = html.match(/var ytInitialData = (\{[\s\S]+?\});<\/script>/);
    if (!match) return [];

    const data = JSON.parse(match[1]);
    const sections =
      data?.contents?.twoColumnSearchResultsRenderer?.primaryContents
        ?.sectionListRenderer?.contents || [];

    const videos: VideoSearchResult[] = [];
    for (const sec of sections) {
      const items = sec?.itemSectionRenderer?.contents || [];
      for (const item of items) {
        const vr = item?.videoRenderer;
        if (!vr?.videoId) continue;
        const title =
          vr.title?.runs?.map((r: { text: string }) => r.text).join("") ||
          "Cooking Video";
        const channel =
          vr.ownerText?.runs?.[0]?.text ||
          vr.shortBylineText?.runs?.[0]?.text ||
          "YouTube Kitchen";
        const duration = vr.lengthText?.simpleText || "";
        const thumbnail =
          vr.thumbnail?.thumbnails?.slice(-1)?.[0]?.url ||
          `https://i.ytimg.com/vi/${vr.videoId}/hqdefault.jpg`;

        videos.push({
          videoId: vr.videoId,
          title,
          channel,
          duration,
          thumbnail,
          url: `https://www.youtube.com/watch?v=${vr.videoId}`,
        });
        if (videos.length >= 4) return videos;
      }
    }
    return videos;
  } catch {
    return [];
  }
}

async function fetchYouTubeCaptions(videoId: string): Promise<CaptionSegment[]> {
  try {
    const res = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: { "User-Agent": USER_AGENT, "Accept-Language": "en-US,en;q=0.9" },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return [];
    const html = await res.text();

    const idx = html.indexOf('"captionTracks":');
    if (idx === -1) return [];
    const slice = html.slice(idx + 16, idx + 8000);
    const arrMatch = slice.match(/^\[[\s\S]*?\]/);
    if (!arrMatch) return [];

    const tracks = JSON.parse(arrMatch[0]) as {
      baseUrl: string;
      languageCode: string;
    }[];
    if (!tracks.length) return [];

    const preferred =
      tracks.find((t) => t.languageCode?.startsWith("en")) || tracks[0];
    const capRes = await fetch(`${preferred.baseUrl}&fmt=json3`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(4500),
    });
    if (!capRes.ok) return [];
    const capJson = await capRes.json();

    const segments: CaptionSegment[] = [];
    for (const ev of capJson?.events || []) {
      if (!ev?.segs) continue;
      const text = ev.segs
        .map((s: { utf8?: string }) => s.utf8 || "")
        .join("")
        .replace(/\n/g, " ")
        .trim();
      if (!text || text === "[Music]") continue;
      segments.push({
        startSec: Math.floor((ev.tStartMs || 0) / 1000),
        text,
      });
    }
    return segments;
  } catch {
    return [];
  }
}

async function searchTheMealDB(query: string): Promise<ExtractedWebRecipe | null> {
  try {
    const res = await fetch(
      `https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(
        query
      )}`,
      { signal: AbortSignal.timeout(4500) }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const meal = data?.meals?.[0];
    if (!meal) return null;

    const ingredients: string[] = [];
    for (let i = 1; i <= 20; i++) {
      const ing = meal[`strIngredient${i}`]?.trim();
      const meas = meal[`strMeasure${i}`]?.trim();
      if (ing) {
        ingredients.push(meas ? `${meas} ${ing}` : ing);
      }
    }

    const instructions = (meal.strInstructions || "")
      .split(/\r?\n|\.\s+/)
      .map((s: string) => s.trim())
      .filter((s: string) => s.length > 15);

    const cuisine = meal.strArea ? `${meal.strArea} ` : "";
    const cat = meal.strCategory ? `${meal.strCategory} ` : "";

    return {
      title: meal.strMeal,
      summary: `${meal.strMeal} is a classic ${cuisine}${cat}dish made with ${ingredients
        .slice(0, 4)
        .join(", ")}. Follow the step-by-step guide below for rich home-style flavor.`,
      prepTime: "25-35 mins",
      ingredients,
      instructions,
      sourceUrl:
        meal.strSource ||
        meal.strYoutube ||
        `https://www.themealdb.com/meal/${meal.idMeal}`,
      sourceName: "TheMealDB",
    };
  } catch {
    return null;
  }
}

async function searchWikibooksRecipes(query: string): Promise<{
  sources: WebRecipeSource[];
  extracted: ExtractedWebRecipe | null;
}> {
  try {
    const searchRes = await fetch(
      `https://en.wikibooks.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        `Cookbook: ${query}`
      )}&srlimit=4&format=json`,
      {
        headers: { "User-Agent": "HomeSathiAI/1.0 (https://vercel.app)" },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!searchRes.ok) return { sources: [], extracted: null };
    const searchData = await searchRes.json();
    const hits = (searchData?.query?.search || []) as {
      title: string;
      snippet: string;
    }[];

    const cookbookHits = hits.filter((h) => h.title.startsWith("Cookbook:"));
    const usable = cookbookHits.length > 0 ? cookbookHits : hits;

    const sources: WebRecipeSource[] = usable.slice(0, 3).map((h) => ({
      title: h.title.replace(/^Cookbook:/, "").trim(),
      url: `https://en.wikibooks.org/wiki/${encodeURIComponent(
        h.title.replace(/ /g, "_")
      )}`,
      siteName: "Wikibooks Cookbook",
      snippet: decodeHtmlEntities(h.snippet || ""),
    }));

    let extracted: ExtractedWebRecipe | null = null;
    if (usable[0]) {
      const pageRes = await fetch(
        `https://en.wikibooks.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(
          usable[0].title
        )}&format=json`,
        {
          headers: { "User-Agent": "HomeSathiAI/1.0 (https://vercel.app)" },
          signal: AbortSignal.timeout(4500),
        }
      );
      if (pageRes.ok) {
        const pageData = await pageRes.json();
        const pages = pageData?.query?.pages || {};
        const firstPage = Object.values(pages)[0] as
          | { title?: string; extract?: string }
          | undefined;
        const extract = firstPage?.extract || "";
        if (extract.length > 60) {
          const lines = extract
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);

          const ingIdx = lines.findIndex((l) => /ingredients/i.test(l));
          const procIdx = lines.findIndex((l) =>
            /procedure|instructions|method|preparation|directions/i.test(l)
          );

          const introLine =
            lines.find(
              (l) => !l.startsWith("==") && l.length > 35 && !/ingredients/i.test(l)
            ) || "";

          const ingredients =
            ingIdx !== -1
              ? lines
                  .slice(ingIdx + 1, procIdx > ingIdx ? procIdx : ingIdx + 14)
                  .filter((l) => !l.startsWith("=="))
                  .slice(0, 14)
              : [];

          const instructions =
            procIdx !== -1
              ? lines
                  .slice(procIdx + 1, procIdx + 12)
                  .filter((l) => !l.startsWith("==") && l.length > 15)
                  .slice(0, 10)
              : lines.filter((l) => !l.startsWith("==") && l.length > 25).slice(0, 8);

          const cleanTitle = (firstPage?.title || usable[0].title)
            .replace(/^Cookbook:/, "")
            .trim();

          if (instructions.length > 0 || ingredients.length > 0) {
            extracted = {
              title: cleanTitle,
              summary:
                introLine ||
                `${cleanTitle} is a flavorful homemade dish prepared with ${ingredients
                  .slice(0, 4)
                  .join(", ")}.`,
              prepTime: "25-35 mins",
              ingredients,
              instructions,
              sourceUrl: sources[0].url,
              sourceName: "Wikibooks Cookbook",
            };
          }
        }
      }
    }

    return { sources, extracted };
  } catch {
    return { sources: [], extracted: null };
  }
}

async function searchDuckDuckGoWebsites(
  query: string
): Promise<WebRecipeSource[]> {
  try {
    const res = await fetch(
      `https://html.duckduckgo.com/html/?q=${encodeURIComponent(
        `${query} recipe ingredients instructions`
      )}`,
      {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return [];
    const html = await res.text();

    const results: WebRecipeSource[] = [];
    const linkRegex =
      /<a[^>]*class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    let m: RegExpExecArray | null;
    while ((m = linkRegex.exec(html)) !== null && results.length < 4) {
      let rawUrl = m[1];
      if (rawUrl.includes("uddg=")) {
        try {
          const parsed = new URL(
            rawUrl.startsWith("//") ? `https:${rawUrl}` : rawUrl
          );
          rawUrl = parsed.searchParams.get("uddg") || rawUrl;
        } catch {
          // keep rawUrl
        }
      }
      if (!rawUrl.startsWith("http") || rawUrl.includes("youtube.com")) continue;
      let siteName = "Recipe Website";
      try {
        siteName = new URL(rawUrl).hostname.replace(/^www\./, "");
      } catch {
        // ignore
      }
      results.push({
        title: decodeHtmlEntities(m[2]),
        url: rawUrl,
        siteName,
        snippet: `Full written recipe & tips on ${siteName}`,
      });
    }
    return results;
  } catch {
    return [];
  }
}

function extractJsonLdRecipe(html: string, url: string): ExtractedWebRecipe | null {
  const scriptRegex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    try {
      const json = JSON.parse(match[1].trim());
      const candidates = Array.isArray(json)
        ? json
        : json["@graph"] && Array.isArray(json["@graph"])
        ? json["@graph"]
        : [json];

      for (const node of candidates) {
        const typeField = node?.["@type"];
        const isRecipe =
          typeField === "Recipe" ||
          (Array.isArray(typeField) && typeField.includes("Recipe"));
        if (!isRecipe) continue;

        const ingredients: string[] = Array.isArray(node.recipeIngredient)
          ? node.recipeIngredient.map((x: unknown) => decodeHtmlEntities(String(x)))
          : [];

        const instructions: string[] = [];
        if (Array.isArray(node.recipeInstructions)) {
          for (const step of node.recipeInstructions) {
            if (typeof step === "string") {
              instructions.push(decodeHtmlEntities(step));
            } else if (step?.text) {
              instructions.push(decodeHtmlEntities(String(step.text)));
            } else if (Array.isArray(step?.itemListElement)) {
              for (const sub of step.itemListElement) {
                if (sub?.text) instructions.push(decodeHtmlEntities(String(sub.text)));
              }
            }
          }
        }

        if (ingredients.length > 0 || instructions.length > 0) {
          let siteName = "Recipe Website";
          try {
            siteName = new URL(url).hostname.replace(/^www\./, "");
          } catch {
            // ignore
          }
          return {
            title: decodeHtmlEntities(String(node.name || "Web Recipe")),
            summary: node.description
              ? decodeHtmlEntities(String(node.description))
              : undefined,
            prepTime: "25 mins",
            ingredients: ingredients.slice(0, 16),
            instructions: instructions.filter((s) => s.length > 8).slice(0, 12),
            sourceUrl: url,
            sourceName: siteName,
          };
        }
      }
    } catch {
      // try next ld+json block
    }
  }
  return null;
}

async function fetchBestWebRecipe(
  sources: WebRecipeSource[]
): Promise<ExtractedWebRecipe | null> {
  for (const src of sources.slice(0, 2)) {
    try {
      const res = await fetch(src.url, {
        headers: { "User-Agent": USER_AGENT },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) continue;
      const html = await res.text();
      const extracted = extractJsonLdRecipe(html, src.url);
      if (extracted && extracted.instructions.length > 0) {
        return extracted;
      }
    } catch {
      // try next site
    }
  }
  return null;
}

async function structureSummaryWithAI(params: {
  query: string;
  language: LanguageCode;
  video?: VideoSearchResult;
  captions: CaptionSegment[];
  webRecipe: ExtractedWebRecipe | null;
  groqKey?: string;
  geminiKey?: string;
  openaiKey?: string;
}): Promise<{
  title: string;
  summary: string;
  tips: string[];
  prepTime: string;
  servings: number;
  ingredients: { item: string; qty: number; unit: string; category: GroceryCategory }[];
  steps: RecipeStep[];
  mode: string;
} | null> {
  const { query, language, video, captions, webRecipe, groqKey, geminiKey, openaiKey } =
    params;
  if (!groqKey && !geminiKey && !openaiKey) return null;

  const langMeta = getLanguageOption(language);
  const totalSec = parseDurationToSeconds(video?.duration);
  const captionSnippet = captions
    .slice(0, 45)
    .map((c) => `[${c.startSec}s] ${c.text}`)
    .join("\n");

  const webContext = webRecipe
    ? `Web Recipe (${webRecipe.sourceName}): ${webRecipe.title}
Ingredients: ${webRecipe.ingredients.join(", ")}
Steps: ${webRecipe.instructions.join(" | ")}`
    : "No structured web recipe extracted — generate accurate authentic home-style recipe details for this dish.";

  const prompt = `Create a helpful Food Summary & Step-by-Step Recipe for "${query}" in ${langMeta.name} (${langMeta.nativeName}) for a busy homemaker.
YouTube Video Reference: ${video ? `${video.title} (${video.duration || "7:00"}, ~${totalSec}s total)` : "None"}
Video Captions:
${captionSnippet || "None"}

${webContext}

Return ONLY valid JSON:
{
  "title": "Dish title in ${langMeta.name}",
  "summary": "Warm 2-3 sentence summary in ${langMeta.name} describing the taste, texture, why families love it, and what to serve it with.",
  "tips": [
    "Practical home cooking tip 1 in ${langMeta.name}",
    "Practical time-saver or kids-friendly tip 2 in ${langMeta.name}"
  ],
  "prepTime": "25 mins",
  "servings": 4,
  "ingredients": [
    {"item": "Ingredient name", "qty": 1, "unit": "cup", "category": "Produce"}
  ],
  "steps": [
    {
      "instruction": "Clear step-by-step instruction in ${langMeta.name}",
      "startSeconds": 15,
      "timerMinutes": 3,
      "timerLabel": "Sauté"
    }
  ]
}
Provide 5 to 8 clear steps. Only include timerMinutes when a step waits/cooks/boils. Category must be one of: "Produce", "Dairy", "Pantry & Spices", "Snacks & Bakery", "Household".`;

  const tryOpenAICompat = async (
    endpoint: string,
    model: string,
    apiKey: string,
    modeName: string
  ) => {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are HomeSathi, a warm culinary assistant. Output valid JSON only.",
          },
          { role: "user", content: prompt },
        ],
        temperature: 0.4,
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content || "";
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
      return { ...parsed, mode: modeName };
    }
    return null;
  };

  try {
    if (groqKey) {
      for (const modelId of [
        "openai/gpt-oss-120b",
        "openai/gpt-oss-20b",
        "llama-3.3-70b-versatile",
      ]) {
        const out = await tryOpenAICompat(
          "https://api.groq.com/openai/v1/chat/completions",
          modelId,
          groqKey,
          "groq-ai"
        );
        if (out) return out;
      }
    }
    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.4,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(12000),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
          return { ...parsed, mode: "gemini-ai" };
        }
      }
    }
    if (openaiKey) {
      const out = await tryOpenAICompat(
        "https://api.openai.com/v1/chat/completions",
        "gpt-4o-mini",
        openaiKey,
        "openai-ai"
      );
      if (out) return out;
    }
  } catch {
    // fallback below
  }
  return null;
}

export async function lookupRecipeFromWebAndYouTube(params: {
  query: string;
  language?: LanguageCode;
  videoId?: string;
  customApiKey?: string;
}): Promise<RecipeSearchResponse> {
  const query = params.query.trim();
  const language: LanguageCode = params.language || "en-IN";
  const customApiKey = (params.customApiKey || "").trim();

  const groqKey = customApiKey.startsWith("gsk_")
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

  const englishQuery = await translateToEnglish(query);

  const [videos, ddgSources, mealDbRecipe, wikiData] = await Promise.all([
    searchYouTubeVideos(query),
    searchDuckDuckGoWebsites(englishQuery),
    searchTheMealDB(englishQuery),
    searchWikibooksRecipes(englishQuery),
  ]);

  const webSources = [...ddgSources, ...wikiData.sources];
  if (mealDbRecipe?.sourceUrl) {
    webSources.push({
      title: mealDbRecipe.title,
      url: mealDbRecipe.sourceUrl,
      siteName: mealDbRecipe.sourceName,
      snippet: `${mealDbRecipe.ingredients.length} ingredients • Step-by-step recipe`,
    });
  }

  const activeVideoId = params.videoId || videos[0]?.videoId;
  const activeVideo =
    videos.find((v) => v.videoId === activeVideoId) || videos[0];

  const [captions, scrapedWebRecipe] = await Promise.all([
    activeVideoId ? fetchYouTubeCaptions(activeVideoId) : Promise.resolve([]),
    fetchBestWebRecipe(ddgSources),
  ]);

  const bestWebRecipe = scrapedWebRecipe || mealDbRecipe || wikiData.extracted;

  const aiStructured = await structureSummaryWithAI({
    query,
    language,
    video: activeVideo,
    captions,
    webRecipe: bestWebRecipe,
    groqKey,
    geminiKey,
    openaiKey,
  });

  if (aiStructured) {
    return {
      query,
      title:
        aiStructured.title ||
        bestWebRecipe?.title ||
        activeVideo?.title ||
        query,
      summary:
        aiStructured.summary ||
        bestWebRecipe?.summary ||
        `${query} — a delicious homemade dish ready in ${
          aiStructured.prepTime || "25 mins"
        }.`,
      tips: Array.isArray(aiStructured.tips) ? aiStructured.tips : [],
      prepTime: aiStructured.prepTime || bestWebRecipe?.prepTime || "25 mins",
      servings: aiStructured.servings || 4,
      sourceUrl: bestWebRecipe?.sourceUrl || activeVideo?.url,
      sourceName:
        bestWebRecipe?.sourceName || activeVideo?.channel || "Web & YouTube",
      ingredients: aiStructured.ingredients || [],
      steps: aiStructured.steps,
      videos,
      activeVideoId,
      webSources,
      transcriptAvailable: captions.length > 0,
      mode: aiStructured.mode,
    };
  }

  const totalSec = parseDurationToSeconds(activeVideo?.duration);
  let fallbackSteps: RecipeStep[] = [];

  if (bestWebRecipe && bestWebRecipe.instructions.length > 0) {
    const stepCount = Math.min(8, bestWebRecipe.instructions.length);
    fallbackSteps = bestWebRecipe.instructions
      .slice(0, stepCount)
      .map((inst, idx) => ({
        instruction: inst,
        startSeconds: Math.round((idx / stepCount) * Math.max(60, totalSec - 30)),
      }));
  } else if (captions.length > 0) {
    const chunkSize = Math.max(1, Math.ceil(captions.length / 7));
    for (let i = 0; i < captions.length; i += chunkSize) {
      const chunk = captions.slice(i, i + chunkSize);
      const text = chunk.map((c) => c.text).join(" ").trim();
      if (text) {
        fallbackSteps.push({
          instruction: text,
          startSeconds: chunk[0].startSec,
        });
      }
    }
  } else {
    fallbackSteps = [
      {
        instruction: `Prepare and chop the fresh base ingredients for ${query} before heating the pan.`,
        startSeconds: 5,
      },
      {
        instruction:
          "Temper whole spices and sauté the aromatic onion-ginger-garlic base until golden and fragrant.",
        startSeconds: Math.round(totalSec * 0.25),
        timerMinutes: 4,
        timerLabel: "Sauté base",
      },
      {
        instruction:
          "Add main ingredients, ground spices, and simmer covered on medium-low flame so flavors blend richly.",
        startSeconds: Math.round(totalSec * 0.55),
        timerMinutes: 8,
        timerLabel: "Simmer dish",
      },
      {
        instruction:
          "Garnish with fresh coriander or cream/lemon as preferred and serve warm with your family's favorite side.",
        startSeconds: Math.round(totalSec * 0.85),
      },
    ];
  }

  const fallbackIngredients = (bestWebRecipe?.ingredients || []).map((line) => ({
    item: line,
    qty: 1,
    unit: "",
    category: guessGroceryCategory(line),
  }));

  const cleanTitle =
    bestWebRecipe?.title || activeVideo?.title?.split("|")[0]?.trim() || `${query}`;

  const fallbackSummary =
    bestWebRecipe?.summary ||
    `${cleanTitle} is a comforting, family-friendly homemade dish (${
      bestWebRecipe?.prepTime || "25-30 mins"
    }). Key ingredients include ${
      fallbackIngredients.length > 0
        ? fallbackIngredients
            .slice(0, 4)
            .map((i) => i.item)
            .join(", ")
        : "fresh pantry spices and everyday produce"
    }. Watch the tutorial video alongside the step summary below!`;

  const rawTips = [
    "Prep and measure spices before turning on the stove for stress-free cooking.",
    "Tap 'Add All to Grocery' to save missing ingredients straight to your list.",
  ];

  const shortLang = getShortLang(language);
  let finalTitle = cleanTitle;
  let finalSummary = fallbackSummary;
  let finalTips = rawTips;
  let finalIngredients = fallbackIngredients;
  let finalSteps = fallbackSteps;

  if (shortLang !== "en") {
    const [tTitle, tSummary, ...tTips] = await translateArray(
      [cleanTitle, fallbackSummary, ...rawTips],
      language
    );
    finalTitle = tTitle;
    finalSummary = tSummary;
    finalTips = tTips.length ? tTips : rawTips;

    if (fallbackSteps.length > 0) {
      const tSteps = await translateArray(
        fallbackSteps.map((s) => s.instruction),
        language
      );
      finalSteps = fallbackSteps.map((s, idx) => ({
        ...s,
        instruction: tSteps[idx] || s.instruction,
      }));
    }

    if (fallbackIngredients.length > 0) {
      const tIngs = await translateArray(
        fallbackIngredients.map((i) => i.item),
        language
      );
      finalIngredients = fallbackIngredients.map((ing, idx) => ({
        ...ing,
        item: tIngs[idx] || ing.item,
      }));
    }
  }

  return {
    query,
    title: finalTitle,
    summary: finalSummary,
    tips: finalTips,
    prepTime: bestWebRecipe?.prepTime || "25 mins",
    servings: 4,
    sourceUrl: bestWebRecipe?.sourceUrl || activeVideo?.url,
    sourceName:
      bestWebRecipe?.sourceName || activeVideo?.channel || "Web & YouTube",
    ingredients: finalIngredients,
    steps: finalSteps,
    videos,
    activeVideoId,
    webSources,
    transcriptAvailable: captions.length > 0,
    mode: "web-extracted",
  };
}
