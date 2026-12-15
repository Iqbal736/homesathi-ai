import { NextRequest, NextResponse } from "next/server";
import {
  pickBalancedEndpoints,
  recordEndpointFailure,
  recordEndpointSuccess,
} from "@/lib/aiLoadBalancer";
import { DEFAULT_WEEKLY_MEAL_PLAN } from "@/lib/defaultData";
import { getLanguageOption } from "@/lib/languages";
import { getShortLang, translateArray } from "@/lib/translate";
import {
  GroceryCategory,
  HealthFilterTag,
  LanguageCode,
  MealPlanDay,
} from "@/lib/types";

interface MealPlanRequest {
  language?: LanguageCode;
  dietPreference?: string;
  healthFilters?: HealthFilterTag[];
  kidsAges?: string;
  customApiKey?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as MealPlanRequest;
    const language: LanguageCode = body.language || "en-IN";
    const langMeta = getLanguageOption(language);
    const diet = body.dietPreference || "Vegetarian";
    const filters = body.healthFilters || [];

    const filterClause =
      filters.length > 0
        ? `STRICTLY follow these health/diet filters: ${filters.join(", ")}.`
        : "Keep meals balanced, home-friendly, and kid-approved.";

    const prompt = `Create a varied 7-day family Weekly Meal & Tiffin Plan (Monday to Sunday) in ${langMeta.name} (${langMeta.nativeName}) for a household with kids ages ${
      body.kidsAges || "6-10"
    } and ${diet} preference.
${filterClause}
Do not repeat the same dish across the week.
Return ONLY valid JSON:
{
  "days": [
    {"day": "Monday", "breakfast": "Dish", "tiffin": "School/Work Tiffin Dish", "dinner": "Dinner Dish"},
    {"day": "Tuesday", "breakfast": "...", "tiffin": "...", "dinner": "..."},
    {"day": "Wednesday", "breakfast": "...", "tiffin": "...", "dinner": "..."},
    {"day": "Thursday", "breakfast": "...", "tiffin": "...", "dinner": "..."},
    {"day": "Friday", "breakfast": "...", "tiffin": "...", "dinner": "..."},
    {"day": "Saturday", "breakfast": "...", "tiffin": "...", "dinner": "..."},
    {"day": "Sunday", "breakfast": "...", "tiffin": "...", "dinner": "..."}
  ],
  "groceries": [
    {"name": "Ingredient", "quantity": "2 kg", "category": "Produce"}
  ]
}
Include 10-14 key weekly groceries grouped with category from: "Produce", "Dairy", "Pantry & Spices", "Snacks & Bakery", "Household".`;

    const endpoints = pickBalancedEndpoints(body.customApiKey);
    for (const ep of endpoints) {
      const started = Date.now();
      try {
        if (ep.provider === "groq" || ep.provider === "openai") {
          const url =
            ep.provider === "groq"
              ? "https://api.groq.com/openai/v1/chat/completions"
              : "https://api.openai.com/v1/chat/completions";
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${ep.apiKey}`,
            },
            body: JSON.stringify({
              model: ep.model,
              messages: [
                {
                  role: "system",
                  content:
                    "You are HomeSathi's weekly meal & tiffin planner. Return valid JSON only.",
                },
                { role: "user", content: prompt },
              ],
              temperature: 0.6,
              max_tokens: 2000,
              response_format: { type: "json_object" },
            }),
            signal: AbortSignal.timeout(18000),
          });
          if (res.ok) {
            const data = await res.json();
            const parsed = JSON.parse(
              data?.choices?.[0]?.message?.content || "{}"
            );
            if (Array.isArray(parsed.days) && parsed.days.length >= 7) {
              recordEndpointSuccess(ep.id, Date.now() - started);
              return NextResponse.json({
                days: parsed.days.slice(0, 7),
                groceries: Array.isArray(parsed.groceries) ? parsed.groceries : [],
                mode: ep.provider,
              });
            }
          }
          recordEndpointFailure(ep.id, res.status === 404 ? 3600 : 45);
        } else if (ep.provider === "gemini") {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
              ep.apiKey
            )}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: {
                  temperature: 0.6,
                  responseMimeType: "application/json",
                },
              }),
              signal: AbortSignal.timeout(18000),
            }
          );
          if (res.ok) {
            const data = await res.json();
            const parsed = JSON.parse(
              data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
            );
            if (Array.isArray(parsed.days) && parsed.days.length >= 7) {
              recordEndpointSuccess(ep.id, Date.now() - started);
              return NextResponse.json({
                days: parsed.days.slice(0, 7),
                groceries: Array.isArray(parsed.groceries) ? parsed.groceries : [],
                mode: "gemini",
              });
            }
          }
          recordEndpointFailure(ep.id, 45);
        }
      } catch {
        recordEndpointFailure(ep.id, 45);
      }
    }

    // Smart localized fallback
    let days: MealPlanDay[] = DEFAULT_WEEKLY_MEAL_PLAN;
    const groceries: {
      name: string;
      quantity: string;
      category: GroceryCategory;
    }[] = [
      { name: "Poha & Suji", quantity: "1 kg each", category: "Pantry & Spices" },
      { name: "Yellow Moong & Toor Dal", quantity: "1 kg each", category: "Pantry & Spices" },
      { name: "Fresh Paneer", quantity: "400 g", category: "Dairy" },
      { name: "Fresh Curd & Milk", quantity: "3 litres", category: "Dairy" },
      { name: "Spinach, Methi & Tomatoes", quantity: "1.5 kg", category: "Produce" },
      { name: "Potatoes, Onions & Bhindi", quantity: "2 kg", category: "Produce" },
    ];

    if (getShortLang(language) !== "en") {
      const flat = days.flatMap((d) => [d.day, d.breakfast, d.tiffin, d.dinner]);
      const tFlat = await translateArray(flat, language);
      days = days.map((d, idx) => ({
        day: tFlat[idx * 4] || d.day,
        breakfast: tFlat[idx * 4 + 1] || d.breakfast,
        tiffin: tFlat[idx * 4 + 2] || d.tiffin,
        dinner: tFlat[idx * 4 + 3] || d.dinner,
      }));
    }

    return NextResponse.json({ days, groceries, mode: "smart-local" });
  } catch (error) {
    console.error("Meal plan error:", error);
    return NextResponse.json(
      { error: "Unable to create meal plan right now." },
      { status: 500 }
    );
  }
}
