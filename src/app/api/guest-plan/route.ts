import { NextRequest, NextResponse } from "next/server";
import {
  pickBalancedEndpoints,
  recordEndpointFailure,
  recordEndpointSuccess,
} from "@/lib/aiLoadBalancer";
import { getLanguageOption } from "@/lib/languages";
import { getShortLang, translateArray } from "@/lib/translate";
import { GroceryCategory, LanguageCode } from "@/lib/types";

interface GuestPlanRequest {
  guests: number;
  occasion: string;
  dietPreference?: string;
  language?: LanguageCode;
  customApiKey?: string;
}

export interface GuestPlanResponse {
  title: string;
  summary: string;
  menu: { course: string; dish: string; note: string }[];
  prepTimeline: { when: string; task: string }[];
  groceries: { name: string; quantity: string; category: GroceryCategory }[];
  mode: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GuestPlanRequest;
    const guests = Math.min(60, Math.max(4, Number(body.guests || 12)));
    const occasion = body.occasion?.trim() || "Family Dinner";
    const diet = body.dietPreference || "Vegetarian";
    const language: LanguageCode = body.language || "en-IN";
    const langMeta = getLanguageOption(language);

    const prompt = `Create a stress-free Guest & Festival Hosting Plan for ${guests} guests for "${occasion}" (${diet} preference) in ${langMeta.name} (${langMeta.nativeName}).
Return ONLY valid JSON:
{
  "title": "Short celebratory title in ${langMeta.name}",
  "summary": "2-sentence reassuring overview for the homemaker in ${langMeta.name}",
  "menu": [
    {"course": "Welcome Drink", "dish": "Dish name", "note": "Make-ahead tip"},
    {"course": "Starter", "dish": "Dish name", "note": "Tip"},
    {"course": "Main Course", "dish": "Dish name", "note": "Tip"},
    {"course": "Bread / Rice", "dish": "Dish name", "note": "Tip"},
    {"course": "Dessert", "dish": "Dish name", "note": "Tip"}
  ],
  "prepTimeline": [
    {"when": "Night Before", "task": "What to prep ahead"},
    {"when": "Morning", "task": "Morning prep task"},
    {"when": "2 Hours Before", "task": "Cooking & setup"},
    {"when": "15 Mins Before", "task": "Final garnish & relax"}
  ],
  "groceries": [
    {"name": "Item scaled for ${guests} guests", "quantity": "e.g. 2 kg", "category": "Produce"}
  ]
}
Scale ALL grocery quantities accurately for ${guests} guests! Category must be one of: "Produce", "Dairy", "Pantry & Spices", "Snacks & Bakery", "Household".`;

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
                  content: "You are HomeSathi's festival & guest hosting planner. Return valid JSON only.",
                },
                { role: "user", content: prompt },
              ],
              temperature: 0.5,
              max_tokens: 1800,
              response_format: { type: "json_object" },
            }),
            signal: AbortSignal.timeout(15000),
          });
          if (res.ok) {
            const data = await res.json();
            const parsed = JSON.parse(data?.choices?.[0]?.message?.content || "{}");
            if (Array.isArray(parsed.menu) && parsed.menu.length > 0) {
              recordEndpointSuccess(ep.id, Date.now() - started);
              return NextResponse.json({ ...parsed, mode: ep.provider });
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
                  temperature: 0.5,
                  responseMimeType: "application/json",
                },
              }),
              signal: AbortSignal.timeout(15000),
            }
          );
          if (res.ok) {
            const data = await res.json();
            const parsed = JSON.parse(
              data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}"
            );
            if (Array.isArray(parsed.menu) && parsed.menu.length > 0) {
              recordEndpointSuccess(ep.id, Date.now() - started);
              return NextResponse.json({ ...parsed, mode: "gemini" });
            }
          }
          recordEndpointFailure(ep.id, 45);
        }
      } catch {
        recordEndpointFailure(ep.id, 45);
      }
    }

    // Fallback scaled plan
    const scale = Math.max(1, Math.round(guests / 4));
    const fallback: GuestPlanResponse = {
      title: `${occasion} Hosting Plan (${guests} Guests)`,
      summary: `A calm, make-ahead ${diet.toLowerCase()} feast scaled for ${guests} guests so you can enjoy time with family instead of rushing in the kitchen.`,
      menu: [
        { course: "Welcome Drink", dish: "Mint Nimbu Pani / Jaljeera", note: "Mix syrup ahead in a pitcher" },
        { course: "Starter", dish: "Crispy Paneer & Corn Tikki", note: "Shape tikkis in the morning" },
        { course: "Main Course", dish: "Paneer Butter Masala + Dal Makhani", note: "Prepare gravy base a night before" },
        { course: "Rice & Bread", dish: "Jeera Pulao + Butter Naan/Roti", note: "Keep rice warm in casserole" },
        { course: "Dessert", dish: "Kesar Badam Kheer / Fruit Custard", note: "Chill 4 hours before serving" },
      ],
      prepTimeline: [
        { when: "Night Before", task: "Soak dal, chop onions/tomatoes, chill dessert base" },
        { when: "Morning", task: "Blend gravy base, shape starters, set serving bowls" },
        { when: "2 Hours Before", task: "Simmer main curry and cook Jeera Pulao" },
        { when: "15 Mins Before", task: "Crisp starters, pour welcome drinks, relax!" },
      ],
      groceries: [
        { name: "Fresh Paneer", quantity: `${250 * scale} g`, category: "Dairy" },
        { name: "Tomatoes & Onions", quantity: `${scale} kg each`, category: "Produce" },
        { name: "Full Cream Milk (for dessert)", quantity: `${Math.ceil(scale * 0.75)} litres`, category: "Dairy" },
        { name: "Basmati Rice", quantity: `${Math.ceil(scale * 0.5)} kg`, category: "Pantry & Spices" },
        { name: "Fresh Lemons & Mint", quantity: `${scale * 4} pcs + 2 bunches`, category: "Produce" },
      ],
      mode: "smart-local",
    };

    if (getShortLang(language) !== "en") {
      const [tTitle, tSummary] = await translateArray(
        [fallback.title, fallback.summary],
        language
      );
      fallback.title = tTitle;
      fallback.summary = tSummary;
    }

    return NextResponse.json(fallback);
  } catch (error) {
    console.error("Guest plan error:", error);
    return NextResponse.json(
      { error: "Unable to generate guest plan right now." },
      { status: 500 }
    );
  }
}
