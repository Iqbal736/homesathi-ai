import { NextRequest, NextResponse } from "next/server";
import {
  getConfiguredEndpoints,
  pickBalancedEndpoints,
  recordEndpointFailure,
  recordEndpointSuccess,
} from "@/lib/aiLoadBalancer";
import { getLanguageOption } from "@/lib/languages";
import { ChatMessage, HealthFilterTag, LanguageCode } from "@/lib/types";

interface VisionRequest {
  imageDataUrl: string;
  mode: "fridge" | "homework" | "general";
  prompt?: string;
  language?: LanguageCode;
  kidsAges?: string;
  dietPreference?: string;
  healthFilters?: HealthFilterTag[];
  customApiKey?: string;
}

function normalizeText(str: string): string {
  return str
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "  ")
    .replace(/\\"/g, '"')
    .trim();
}

function parseStructuredJson(
  raw: string
): { reply: string; actionCard?: ChatMessage["actionCard"] } | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (typeof parsed.reply === "string") {
      return {
        reply: normalizeText(parsed.reply),
        actionCard: parsed.actionCard ?? undefined,
      };
    }
  } catch {
    const partial = raw.match(/"reply"\s*:\s*"([\s\S]*?)(?:"\s*,\s*"actionCard"|"\s*\}|$)/);
    if (partial?.[1]) {
      return { reply: normalizeText(partial[1]) };
    }
    if (raw && raw.trim()) {
      return { reply: normalizeText(raw) };
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as VisionRequest;
    if (!body?.imageDataUrl?.startsWith("data:image/")) {
      return NextResponse.json(
        { error: "Valid image is required" },
        { status: 400 }
      );
    }

    const language: LanguageCode = body.language || "en-IN";
    const langMeta = getLanguageOption(language);
    const mode = body.mode || "general";

    const allEndpoints = getConfiguredEndpoints(body.customApiKey);
    const groqKeys = Array.from(
      new Set(
        allEndpoints.filter((e) => e.provider === "groq").map((e) => e.apiKey)
      )
    );
    const geminiEndpoints = allEndpoints.filter((e) => e.provider === "gemini");
    const openaiEndpoints = allEndpoints.filter((e) => e.provider === "openai");

    let rateLimitedWaitSec = 0;

    // 1. Two-Stage Groq Vision Pipeline:
    // Stage A: Lean accurate visual scan with qwen/qwen3.8-27b (<=350 output tokens so it stays well under 1000 OTPM)
    // Stage B: Rich structured multilingual response + Action Card via openai/gpt-oss-120b
    for (const key of groqKeys) {
      const epId = `groq-vision:${key.slice(0, 6)}`;
      const started = Date.now();
      const scanPrompt =
        mode === "fridge"
          ? "List every visible food item, vegetable, dairy, grain, or leftover in this photo accurately and concisely."
          : mode === "homework"
          ? "Transcribe all visible text, math problems, questions, numbers, or diagrams in this homework photo accurately word-for-word."
          : "Read all visible text and describe what is clearly shown in this photo concisely and accurately.";

      try {
        const visionRes = await fetch(
          "https://api.groq.com/openai/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify({
              model: "qwen/qwen3.8-27b",
              max_tokens: 350,
              temperature: 0.2,
              messages: [
                {
                  role: "user",
                  content: [
                    { type: "text", text: scanPrompt },
                    {
                      type: "image_url",
                      image_url: { url: body.imageDataUrl },
                    },
                  ],
                },
              ],
            }),
            signal: AbortSignal.timeout(22000),
          }
        );

        if (visionRes.status === 429) {
          const retryHeader = Number(visionRes.headers.get("retry-after") || "15");
          rateLimitedWaitSec = Math.max(rateLimitedWaitSec, retryHeader);
          recordEndpointFailure(epId, 20);
          continue;
        }

        if (!visionRes.ok) {
          recordEndpointFailure(epId, 30);
          continue;
        }

        const visionData = await visionRes.json();
        const extractedVisualText = (
          visionData?.choices?.[0]?.message?.content || ""
        ).trim();

        if (!extractedVisualText) {
          recordEndpointFailure(epId, 20);
          continue;
        }

        recordEndpointSuccess(epId, Date.now() - started);

        // Stage B: Structure into warm multilingual reply + Recipe/Kids card using fast text pool
        const filterNote =
          body.healthFilters && body.healthFilters.length > 0
            ? ` Follow these family health/diet filters: ${body.healthFilters.join(
                ", "
              )}.`
            : "";

        const roleDirective =
          mode === "fridge"
            ? `Using the ingredients seen in the photo, create a practical ${
                body.dietPreference || "Vegetarian"
              } family recipe card ("actionCard.type": "recipe").${filterNote}`
            : mode === "homework"
            ? `Explain every question/problem seen in the photo step-by-step simply for a ${
                body.kidsAges || "7"
              }-year-old so mom can teach it easily, and include a kidsLesson card ("actionCard.type": "kids") with practice quizQuestions.`
            : `Helpfully answer based on what was seen in the photo. If it is food/ingredients, attach a "recipe" actionCard.${filterNote} If it is homework/study material, attach a "kids" actionCard. Otherwise set "actionCard": null.`;

        const stageBPrompt = `Photo scan contents:
"""
${extractedVisualText}
"""
User's question: ${body.prompt || "Please help me with this photo."}

Respond ONLY in ${langMeta.name} (${langMeta.nativeName}).
${roleDirective}
Return ONLY valid JSON:
{
  "reply": "Warm, clear, complete explanation in ${langMeta.name}",
  "actionCard": null | {
    "type": "recipe" | "kids",
    "recipe": {
      "id": "photo-recipe",
      "title": "Dish title in ${langMeta.name}",
      "prepTime": "20 mins",
      "servings": 4,
      "tags": ["From Photo"],
      "ingredients": [{"item": "Ingredient", "qty": 1, "unit": "cup", "category": "Produce"}],
      "steps": [{"instruction": "Step", "timerMinutes": 5, "timerLabel": "Cook"}]
    },
    "kidsLesson": {
      "title": "Topic",
      "ageGroup": "6-8",
      "subject": "Study Help",
      "storyOrExplanation": "Simple explanation in ${langMeta.name}",
      "parentTip": "Tip for mom",
      "quizQuestions": [
        {"question": "Practice question", "options": ["A", "B", "C"], "correctIndex": 0, "encouragement": "Great job!"}
      ]
    }
  }
}`;

        const textEndpoints = pickBalancedEndpoints(body.customApiKey).filter(
          (e) => e.provider === "groq"
        );
        for (const tp of textEndpoints) {
          const tStart = Date.now();
          try {
            const sendText = (useJson: boolean) =>
              fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${tp.apiKey}`,
                },
                body: JSON.stringify({
                  model: tp.model,
                  max_tokens: 1800,
                  temperature: 0.4,
                  messages: [{ role: "user", content: stageBPrompt }],
                  ...(useJson ? { response_format: { type: "json_object" } } : {}),
                }),
                signal: AbortSignal.timeout(18000),
              });
            let tRes = await sendText(true);
            if (tRes.status === 400) tRes = await sendText(false);
            if (tRes.ok) {
              const tData = await tRes.json();
              const raw = tData?.choices?.[0]?.message?.content || "";
              const parsed = parseStructuredJson(raw);
              if (parsed) {
                recordEndpointSuccess(tp.id, Date.now() - tStart);
                return NextResponse.json({
                  ...parsed,
                  mode: "groq-vision",
                  model: `qwen3.8 + ${tp.model}`,
                });
              }
            }
            recordEndpointFailure(tp.id, tRes.status === 404 ? 3600 : 30);
          } catch {
            recordEndpointFailure(tp.id, 30);
          }
        }

        // If Stage B failed, return Stage A visual scan directly so user STILL gets the scanned text!
        return NextResponse.json({
          reply: extractedVisualText,
          mode: "groq-vision",
          model: "qwen/qwen3.8-27b",
        });
      } catch {
        recordEndpointFailure(epId, 20);
      }
    }

    // 2. Try Gemini Vision
    const fullPrompt = `Respond in ${langMeta.name} (${langMeta.nativeName}). Mode: ${mode}. User note: ${
      body.prompt || "Analyze this photo"
    }. Return JSON {"reply": "...", "actionCard": null}.`;

    for (const ep of geminiEndpoints) {
      const started = Date.now();
      try {
        const match = body.imageDataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
        if (!match) continue;
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            ep.apiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: fullPrompt },
                    { inline_data: { mime_type: match[1], data: match[2] } },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.4,
                responseMimeType: "application/json",
              },
            }),
            signal: AbortSignal.timeout(20000),
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const parsed = parseStructuredJson(text);
          if (parsed) {
            recordEndpointSuccess(ep.id, Date.now() - started);
            return NextResponse.json({ ...parsed, mode: "gemini-vision" });
          }
        }
      } catch {
        recordEndpointFailure(ep.id, 30);
      }
    }

    // 3. Try OpenAI Vision
    for (const ep of openaiEndpoints) {
      const started = Date.now();
      try {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${ep.apiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            max_tokens: 900,
            messages: [
              {
                role: "user",
                content: [
                  { type: "text", text: fullPrompt },
                  { type: "image_url", image_url: { url: body.imageDataUrl } },
                ],
              },
            ],
          }),
          signal: AbortSignal.timeout(20000),
        });
        if (res.ok) {
          const data = await res.json();
          const text = data?.choices?.[0]?.message?.content || "";
          const parsed = parseStructuredJson(text);
          if (parsed) {
            recordEndpointSuccess(ep.id, Date.now() - started);
            return NextResponse.json({ ...parsed, mode: "openai-vision" });
          }
        }
      } catch {
        recordEndpointFailure(ep.id, 30);
      }
    }

    const waitHint =
      rateLimitedWaitSec > 0
        ? `Photo scanner is cooling down for ~${rateLimitedWaitSec}s on the free tier. Please tap send again in a few seconds!`
        : "I received your photo, but the vision service is temporarily busy. Please try again in a few seconds!";

    return NextResponse.json(
      { error: "VISION_UNAVAILABLE", reply: waitHint },
      { status: 503 }
    );
  } catch (error) {
    console.error("Vision route error:", error);
    return NextResponse.json(
      { error: "Unable to process photo right now." },
      { status: 500 }
    );
  }
}
