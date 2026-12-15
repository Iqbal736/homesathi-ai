import { NextRequest, NextResponse } from "next/server";
import {
  pickBalancedEndpoints,
  recordEndpointFailure,
  recordEndpointSuccess,
} from "@/lib/aiLoadBalancer";
import { getLanguageOption } from "@/lib/languages";
import { getShortLang, translateArray } from "@/lib/translate";
import { IdeaPlanData, LanguageCode } from "@/lib/types";

interface IdeaCoachRequest {
  idea: string;
  history?: { role: "user" | "assistant"; content: string }[];
  language?: LanguageCode;
  userName?: string;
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

function safeParseIdeaJson(
  raw: string
): { reply: string; plan?: IdeaPlanData } | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned);
    if (typeof parsed.reply === "string") {
      const plan = parsed.plan
        ? {
            title: normalizeText(String(parsed.plan.title || "Your Idea Plan")),
            summary: normalizeText(String(parsed.plan.summary || "")),
            howToDoIt: Array.isArray(parsed.plan.howToDoIt)
              ? parsed.plan.howToDoIt.map((s: unknown) => normalizeText(String(s)))
              : [],
            expectedOutcomes: Array.isArray(parsed.plan.expectedOutcomes)
              ? parsed.plan.expectedOutcomes.map((s: unknown) =>
                  normalizeText(String(s))
                )
              : [],
            whatToComplete: Array.isArray(parsed.plan.whatToComplete)
              ? parsed.plan.whatToComplete.map(
                  (w: { task?: unknown; estimatedTime?: unknown }) => ({
                    task: normalizeText(String(w?.task || "")),
                    estimatedTime: normalizeText(
                      String(w?.estimatedTime || "15 mins")
                    ),
                  })
                )
              : [],
            firstStepToday: normalizeText(
              String(parsed.plan.firstStepToday || "")
            ),
          }
        : undefined;

      return {
        reply: normalizeText(parsed.reply),
        plan,
      };
    }
  } catch {
    if (raw && raw.trim()) {
      return { reply: normalizeText(raw) };
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as IdeaCoachRequest;
    const idea = body.idea?.trim();
    if (!idea) {
      return NextResponse.json({ error: "Idea is required" }, { status: 400 });
    }

    const language: LanguageCode = body.language || "en-IN";
    const langMeta = getLanguageOption(language);
    const history = body.history || [];
    const customKey = (body.customApiKey || "").trim();
    const balancedEndpoints = pickBalancedEndpoints(customKey);

    const systemPrompt = `You are HomeSathi's warm, practical Idea & Empowerment Coach for homemakers/housewives.
User Name: ${body.userName || "Friend"}
Preferred Language: ${langMeta.name} (${langMeta.nativeName})

When the user shares ANY idea (home business, family routine improvement, kids project, saving money, cooking/catering, hobby, organizing) or asks a follow-up question:
1. ALWAYS respond in ${langMeta.name} (${langMeta.nativeName}) warmly and conversationally.
2. Explain clearly:
   - How to do it (practical home-friendly steps)
   - What outcomes/results she can realistically expect
   - Exactly what she needs to do & prepare to complete it
3. Return ONLY valid JSON (no markdown fences):
{
  "reply": "Warm conversational response in ${langMeta.name} encouraging her and answering any follow-up questions",
  "plan": {
    "title": "Short title for her idea in ${langMeta.name}",
    "summary": "1-2 sentence encouraging overview in ${langMeta.name}",
    "howToDoIt": [
      "Step 1: clear practical instruction",
      "Step 2: ...",
      "Step 3: ...",
      "Step 4: ..."
    ],
    "expectedOutcomes": [
      "Week 1 outcome...",
      "Month 1 outcome...",
      "Personal/family benefit..."
    ],
    "whatToComplete": [
      {"task": "Actionable item she must finish", "estimatedTime": "15 mins"},
      {"task": "Actionable item 2", "estimatedTime": "30 mins"},
      {"task": "Actionable item 3", "estimatedTime": "20 mins"},
      {"task": "Actionable item 4", "estimatedTime": "15 mins"}
    ],
    "firstStepToday": "One tiny 10-minute action she can do today to begin"
  }
}
For follow-up questions (e.g. pricing, materials, time management), still include an updated or focused "plan" if helpful, or keep "reply" rich and detailed.`;

    for (const ep of balancedEndpoints) {
      const started = Date.now();
      try {
        if (ep.provider === "groq" || ep.provider === "openai") {
          const endpoint =
            ep.provider === "groq"
              ? "https://api.groq.com/openai/v1/chat/completions"
              : "https://api.openai.com/v1/chat/completions";
          const messages = [
            { role: "system", content: systemPrompt },
            ...history.slice(-8),
            { role: "user", content: idea },
          ];
          const sendReq = (useJson: boolean) =>
            fetch(endpoint, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${ep.apiKey}`,
              },
              body: JSON.stringify({
                model: ep.model,
                messages,
                temperature: 0.7,
                max_tokens: 2400,
                ...(useJson ? { response_format: { type: "json_object" } } : {}),
              }),
              signal: AbortSignal.timeout(18000),
            });

          let res = await sendReq(true);
          if (res.status === 400) res = await sendReq(false);
          if (res.ok) {
            const data = await res.json();
            const text = data?.choices?.[0]?.message?.content || "";
            const parsed = safeParseIdeaJson(text);
            if (parsed) {
              recordEndpointSuccess(ep.id, Date.now() - started);
              return NextResponse.json({
                ...parsed,
                mode: ep.provider,
                model: ep.model,
                lbNode: ep.id,
              });
            }
          }
          recordEndpointFailure(ep.id, res.status === 404 ? 3600 : 45);
        } else if (ep.provider === "gemini") {
          const contents = [
            ...history.slice(-8).map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [{ text: m.content }],
            })),
            { role: "user", parts: [{ text: idea }] },
          ];
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
              ep.apiKey
            )}`,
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
              signal: AbortSignal.timeout(18000),
            }
          );
          if (res.ok) {
            const data = await res.json();
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
            const parsed = safeParseIdeaJson(text);
            if (parsed) {
              recordEndpointSuccess(ep.id, Date.now() - started);
              return NextResponse.json({
                ...parsed,
                mode: "gemini",
                model: ep.model,
                lbNode: ep.id,
              });
            }
          }
          recordEndpointFailure(ep.id, 45);
        }
      } catch {
        recordEndpointFailure(ep.id, 45);
      }
    }

    // Localized smart fallback if no LLM key is configured
    const rawStrings = [
      `That is a wonderful idea: "${idea}"! Here is a step-by-step roadmap of how to do it, what outcomes you can expect, and what tasks to complete first.`,
      `Action Plan: ${idea}`,
      `A practical home-friendly plan to turn "${idea}" into real results without overwhelming your daily family schedule.`,
      "Break the idea into a small 3-day test from home using items you already have.",
      "Pick one fixed 30-minute slot in your daily routine to work on it consistently.",
      "Share a sample with 3 trusted family members or neighbors to get honest feedback.",
      "Refine based on feedback and grow steadily step by step.",
      "Week 1: Clear confidence, tested first version, and zero wasted money.",
      "Month 1: Smooth weekly habit, positive feedback, and measurable savings or side-income.",
      "Long-term: Stronger personal independence and pride in building something of your own.",
      "Write down your exact goal and budget limit on 1 page",
      "List materials or ingredients already available at home",
      "Complete your first mini trial and note improvements",
      "Block 20 minutes in your Routine tab for tomorrow",
      "Spend 10 minutes today listing the 3 things you already have at home to start this.",
    ];

    const finalStrings =
      getShortLang(language) === "en"
        ? rawStrings
        : await translateArray(rawStrings, language);

    return NextResponse.json({
      reply: finalStrings[0],
      plan: {
        title: finalStrings[1],
        summary: finalStrings[2],
        howToDoIt: finalStrings.slice(3, 7),
        expectedOutcomes: finalStrings.slice(7, 10),
        whatToComplete: [
          { task: finalStrings[10], estimatedTime: "10 mins" },
          { task: finalStrings[11], estimatedTime: "15 mins" },
          { task: finalStrings[12], estimatedTime: "30 mins" },
          { task: finalStrings[13], estimatedTime: "5 mins" },
        ],
        firstStepToday: finalStrings[14],
      },
      mode: "smart-local",
    });
  } catch (error) {
    console.error("Idea coach error:", error);
    return NextResponse.json(
      { error: "Unable to process your idea right now." },
      { status: 500 }
    );
  }
}
