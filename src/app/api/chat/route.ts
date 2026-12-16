import { NextRequest, NextResponse } from "next/server";
import {
  pickBalancedEndpoints,
  recordEndpointFailure,
  recordEndpointSuccess,
} from "@/lib/aiLoadBalancer";
import { getLanguageOption } from "@/lib/languages";
import { buildLocalAssistantReply } from "@/lib/localAssistant";
import { lookupRecipeFromWebAndYouTube } from "@/lib/recipeLookup";
import {
  buildDynamicTopicLesson,
  fetchDynamicTopicSummary,
} from "@/lib/smartWebFallback";
import { getShortLang, translateArray, translateText } from "@/lib/translate";
import { ChatMessage, HealthFilterTag, LanguageCode } from "@/lib/types";

interface ChatApiRequest {
  message: string;
  history?: { role: "user" | "assistant"; content: string }[];
  language: LanguageCode;
  userName?: string;
  kidsAges?: string;
  dietPreference?: string;
  healthFilters?: HealthFilterTag[];
  customApiKey?: string;
  customProvider?: "auto" | "gemini" | "groq" | "openai";
}

function buildSystemPrompt(req: ChatApiRequest): string {
  const lang = getLanguageOption(req.language);
  const filters =
    req.healthFilters && req.healthFilters.length > 0
      ? `\n- Family Health & Dietary Filters (MUST follow for any food/recipe suggestions): ${req.healthFilters.join(
          ", "
        )}`
      : "";
  return `You are HomeSathi, an empathetic, warm, innovative AI home & family companion designed specifically for homemakers/housewives.
Primary user context:
- User Name: ${req.userName || "Friend"}
- Preferred Language: ${lang.name} (${lang.nativeName}, code ${lang.code})
- Kids Ages: ${req.kidsAges || "6-10"}
- Diet Preference: ${req.dietPreference || "Vegetarian"}${filters}

IMPORTANT RULES:
1. ALWAYS write your conversational reply in ${lang.name} (${lang.nativeName}) using natural, warm, respectful everyday phrasing.
2. ALWAYS fulfill the user's exact request and requested quantity! If the user asks for 10 questions, a 7-day meal plan, 15 vocabulary words, or a detailed explanation, provide ALL of them completely — never truncate to 1 question or 2 sentences when they asked for more.
3. Use real line breaks inside strings (not literal escaped characters).
4. Return ONLY valid JSON (no markdown fences) matching this exact structure:
{
  "reply": "Your complete, warm response in ${lang.name} directly answering everything the user asked for",
  "actionCard": null | {
    "type": "recipe" | "kids" | "routine" | "grocery",
    "recipe": {
      "id": "unique-slug",
      "title": "Recipe title in ${lang.name}",
      "prepTime": "15 mins",
      "servings": 4,
      "tags": ["Tag1", "Tag2"],
      "ingredients": [{"item": "Ingredient", "qty": 1, "unit": "cup", "category": "Produce"}],
      "steps": [{"instruction": "Clear step", "timerMinutes": 5, "timerLabel": "Cook"}]
    },
    "kidsLesson": {
      "title": "Topic title",
      "ageGroup": "6-8",
      "subject": "Math",
      "storyOrExplanation": "Helpful story or explanation in ${lang.name}",
      "parentTip": "Practical tip for mom",
      "quizQuestions": [
        {
          "question": "Question 1 in ${lang.name}",
          "options": ["Option A", "Option B", "Option C"],
          "correctIndex": 0,
          "encouragement": "Praise message!"
        }
      ]
    },
    "routines": [
      {"title": "Task", "timeOfDay": "morning", "durationMinutes": 15, "tip": "Helpful tip"}
    ],
    "groceries": [
      {"name": "Item", "quantity": "500 g", "category": "Produce"}
    ]
  }
}
If the user asks for N quiz questions (e.g. "give 10 questions"), put ALL N questions inside "kidsLesson.quizQuestions" (each with 3 options and correctIndex 0-2) AND summarize cleanly in "reply". Include an actionCard whenever the user asks about cooking/recipes/meals/food/leftovers, teaching kids/homework/stories/quizzes, routines/schedules, or groceries! Whenever you suggest or recommend any food, dish, or meal, ALWAYS include an actionCard with "type": "recipe" populated with your top recommended dish ("title" as a clean, searchable dish name like "Paneer Butter Masala" or "Moong Dal Khichdi", plus ingredients and steps). Category for groceries/ingredients must be one of: "Produce", "Dairy", "Pantry & Spices", "Snacks & Bakery", "Household".`;
}

function normalizeText(str: string): string {
  return str
    .replace(/\\r\\n/g, "\n")
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "  ")
    .replace(/\\"/g, '"')
    .trim();
}

function safeParseModelJson(raw: string): { reply: string; actionCard?: ChatMessage["actionCard"] } | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    const candidate = jsonMatch ? jsonMatch[0] : cleaned;
    const parsed = JSON.parse(candidate);
    if (typeof parsed.reply === "string") {
      const card = parsed.actionCard ?? undefined;
      if (card?.kidsLesson?.storyOrExplanation) {
        card.kidsLesson.storyOrExplanation = normalizeText(
          card.kidsLesson.storyOrExplanation
        );
      }
      return {
        reply: normalizeText(parsed.reply),
        actionCard: card,
      };
    }
  } catch {
    // If JSON was truncated or malformed, try extracting "reply": "..." cleanly
    const replyMatch = raw.match(/"reply"\s*:\s*"([\s\S]*?)(?:"\s*,\s*"actionCard"|"\s*\})/);
    if (replyMatch?.[1]) {
      return { reply: normalizeText(replyMatch[1]) };
    }
    if (raw && raw.trim().length > 0) {
      return { reply: normalizeText(raw) };
    }
  }
  return null;
}

async function callGemini(apiKey: string, systemPrompt: string, history: { role: string; content: string }[], message: string) {
  const contents = [
    ...history.slice(-6).map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Gemini error ${res.status}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
  return safeParseModelJson(text);
}

async function callOpenAICompatible(
  endpoint: string,
  model: string,
  apiKey: string,
  systemPrompt: string,
  history: { role: string; content: string }[],
  message: string
) {
  const messages = [
    { role: "system", content: systemPrompt },
    ...history.slice(-6),
    { role: "user", content: message },
  ];

  const sendReq = async (useJsonMode: boolean) => {
    return fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.7,
        max_tokens: 2600,
        ...(useJsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: AbortSignal.timeout(20000),
    });
  };

  let res = await sendReq(true);
  if (res.status === 400) {
    // Retry without strict json_object mode if multilingual output triggered json_validate_failed
    res = await sendReq(false);
  }

  if (!res.ok) {
    throw new Error(`Provider error ${res.status}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content ?? "";
  return safeParseModelJson(text);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ChatApiRequest;
    if (!body?.message?.trim()) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 });
    }

    const language: LanguageCode = body.language || "en-IN";
    const history = body.history || [];
    const systemPrompt = buildSystemPrompt(body);

    const customKey = body.customApiKey?.trim();
    const balancedEndpoints = pickBalancedEndpoints(customKey);

    for (const ep of balancedEndpoints) {
      const started = Date.now();
      try {
        let result: { reply: string; actionCard?: ChatMessage["actionCard"] } | null =
          null;
        if (ep.provider === "gemini") {
          result = await callGemini(
            ep.apiKey,
            systemPrompt,
            history,
            body.message
          );
        } else if (ep.provider === "groq") {
          result = await callOpenAICompatible(
            "https://api.groq.com/openai/v1/chat/completions",
            ep.model,
            ep.apiKey,
            systemPrompt,
            history,
            body.message
          );
        } else if (ep.provider === "openai") {
          result = await callOpenAICompatible(
            "https://api.openai.com/v1/chat/completions",
            ep.model,
            ep.apiKey,
            systemPrompt,
            history,
            body.message
          );
        }

        if (result) {
          recordEndpointSuccess(ep.id, Date.now() - started);
          return NextResponse.json({
            ...result,
            mode: ep.provider,
            model: ep.model,
            workerPort: process.env.PORT || "3000",
            lbNode: ep.id,
          });
        }
        recordEndpointFailure(ep.id, 45);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        const cooldown = msg.includes("404") ? 3600 : 45;
        recordEndpointFailure(ep.id, cooldown);
        console.warn(`Balanced endpoint ${ep.id} failed:`, err);
      }
    }

    // If no LLM key is configured, route intelligently by user intent:
    const lowerMsg = body.message.toLowerCase();
    const isNonFoodMake =
      /routine|schedule|plan|budget|habit|study|homework|clean|chore|teach|business|time/.test(
        lowerMsg
      );
    const isFoodQuery =
      !isNonFoodMake &&
      /how to make|how do i make|how to cook|recipe|cook|dish|food|biryani|paneer|paratha|dosa|pasta|curry|cake|soup|dal|khichdi|pulao|noodles|chutney|sambar|masala|roti|breakfast|lunch|dinner|snack|pav bhaji|samosa|halwa|kheer|chicken|mutton|fish|egg|rice|aloo|chole|rajma|idli|upma|poha|pizza|burger|sandwich|salad|tea|chai|coffee|रेसिपी|बनाना|खाना|सब्जी|রান্না|சமையல்|వంట|स्वयंपाक|રસોઈ|receta|وصفة|recette/.test(
        lowerMsg
      );

    if (isFoodQuery && !/leftover|बची|বাসি|மீத|మిగిలిన/.test(lowerMsg)) {
      const cleanedDish = body.message
        .replace(
          /how do i make|how to make|how to cook|give me|recipe for|recipes for|summary of|tell me|show me|please|can you|recipe|बनाने की विधि|की रेसिपी|कैसे बनाएं/gi,
          " "
        )
        .replace(/\s+/g, " ")
        .trim();
      const dishQuery = cleanedDish.length >= 3 ? cleanedDish : body.message;
      const webRecipe = await lookupRecipeFromWebAndYouTube({
        query: dishQuery,
        language,
        customApiKey: body.customApiKey,
      });

      return NextResponse.json({
        reply: webRecipe.summary,
        actionCard: {
          type: "recipe",
          recipe: {
            id: `web-${Date.now()}`,
            title: webRecipe.title,
            summary: webRecipe.summary,
            prepTime: webRecipe.prepTime,
            servings: webRecipe.servings,
            tags: [
              webRecipe.sourceName || "Web & YouTube",
              ...(webRecipe.activeVideoId ? ["Video Included"] : []),
            ],
            videoId: webRecipe.activeVideoId,
            sourceName: webRecipe.sourceName,
            sourceUrl: webRecipe.sourceUrl,
            ingredients: webRecipe.ingredients,
            steps: webRecipe.steps,
          },
        },
        mode: webRecipe.mode,
      });
    }

    // Dynamic kids teaching / homework / factual topic lookup (unique answer per topic!)
    if (/teach|explain|homework|what is|what are|who is|why does|how does|science|history|planet|solar|fraction|math|बच्च|पढ़|समझा/.test(lowerMsg) && !/fraction/.test(lowerMsg)) {
      const dynamicLesson = await buildDynamicTopicLesson(body.message, language);
      if (dynamicLesson) {
        return NextResponse.json({ ...dynamicLesson, mode: "smart-web" });
      }
    }

    // Check specific local intents (groceries, routines, leftovers, preset kids quizzes)
    const fallback = buildLocalAssistantReply(
      body.message,
      language,
      body.dietPreference || "Vegetarian"
    );
    if (fallback.actionCard) {
      const shortLang = getShortLang(language);
      if (shortLang !== "en") {
        if (fallback.actionCard.type === "routine" && fallback.actionCard.routines) {
          const tTitles = await translateArray(
            fallback.actionCard.routines.map((r) => r.title),
            language
          );
          fallback.actionCard.routines = fallback.actionCard.routines.map((r, i) => ({
            ...r,
            title: tTitles[i] || r.title,
          }));
        } else if (fallback.actionCard.type === "kids" && fallback.actionCard.kidsLesson) {
          const k = fallback.actionCard.kidsLesson;
          const [tTitle, tStory, tTip] = await translateArray(
            [k.title, k.storyOrExplanation, k.parentTip],
            language
          );
          k.title = tTitle;
          k.storyOrExplanation = tStory;
          k.parentTip = tTip;
          if (k.quizQuestion) {
            const [tQ, tEnc, ...tOpts] = await translateArray(
              [k.quizQuestion.question, k.quizQuestion.encouragement, ...k.quizQuestion.options],
              language
            );
            k.quizQuestion.question = tQ;
            k.quizQuestion.encouragement = tEnc;
            if (tOpts.length === k.quizQuestion.options.length) {
              k.quizQuestion.options = tOpts;
            }
          }
        } else if (fallback.actionCard.type === "recipe" && fallback.actionCard.recipe) {
          const rec = fallback.actionCard.recipe;
          const [tTitle, ...tSteps] = await translateArray(
            [rec.title, ...rec.steps.map((s) => s.instruction)],
            language
          );
          rec.title = tTitle;
          rec.steps = rec.steps.map((s, i) => ({
            ...s,
            instruction: tSteps[i] || s.instruction,
          }));
        } else if (fallback.actionCard.type === "grocery" && fallback.actionCard.groceries) {
          const tNames = await translateArray(
            fallback.actionCard.groceries.map((g) => g.name),
            language
          );
          fallback.actionCard.groceries = fallback.actionCard.groceries.map((g, i) => ({
            ...g,
            name: tNames[i] || g.name,
          }));
        }
      }
      return NextResponse.json({ ...fallback, mode: "smart-local" });
    }

    // For any other open-ended question without an LLM key, search Wikipedia / DuckDuckGo in the chosen language
    const dynamicAnswer = await fetchDynamicTopicSummary(body.message, language);
    if (dynamicAnswer) {
      return NextResponse.json({
        reply: `${dynamicAnswer.title}: ${dynamicAnswer.summary}`,
        mode: "smart-web",
      });
    }

    const localizedReply =
      getShortLang(language) === "en"
        ? fallback.reply
        : await translateText(fallback.reply, language);

    return NextResponse.json({
      reply: localizedReply,
      mode: "smart-local",
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Unable to process message right now." },
      { status: 500 }
    );
  }
}
