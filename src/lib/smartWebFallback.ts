import { getShortLang, translateArray, translateText } from "./translate";
import { ChatMessage, KidsLessonCard, LanguageCode } from "./types";

function cleanTopicText(input: string): string {
  return input
    .replace(
      /^(what is|what are|who is|who was|explain|tell me about|how does|how do|why does|why do|teach me|teach my kid|teach my child|help me teach|define|meaning of)\s+/i,
      ""
    )
    .replace(
      /\b(to|for)\s+(my\s+)?(kid|kids|child|children|son|daughter|toddler)\b/gi,
      ""
    )
    .replace(/\b(simply|in simple words|like i'm \d+)\b/gi, "")
    .replace(/[?!.।]+$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function queryWikipediaBySubdomain(
  subdomain: string,
  topic: string
): Promise<{ title: string; summary: string; url?: string } | null> {
  try {
    const searchRes = await fetch(
      `https://${subdomain}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
        topic
      )}&srlimit=2&format=json`,
      {
        headers: { "User-Agent": "HomeSathiAI/1.0" },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!searchRes.ok) return null;
    const searchData = await searchRes.json();
    const hitTitle = searchData?.query?.search?.[0]?.title as string | undefined;
    if (!hitTitle) return null;

    const sumRes = await fetch(
      `https://${subdomain}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(
        hitTitle.replace(/ /g, "_")
      )}`,
      {
        headers: { "User-Agent": "HomeSathiAI/1.0" },
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!sumRes.ok) return null;
    const sumJson = await sumRes.json();
    if (!sumJson?.extract) return null;

    const sentences = String(sumJson.extract)
      .split(/(?<=[.!?।])\s+/)
      .slice(0, 3)
      .join(" ");

    return {
      title: sumJson.title || hitTitle,
      summary: sentences,
      url: sumJson.content_urls?.desktop?.page,
    };
  } catch {
    return null;
  }
}

export async function fetchDynamicTopicSummary(
  rawQuery: string,
  language: LanguageCode = "en-IN"
): Promise<{ title: string; summary: string; url?: string } | null> {
  const topic = cleanTopicText(rawQuery);
  if (!topic || topic.length < 2) return null;

  const shortLang = getShortLang(language);

  // 1. Try native-language Wikipedia first (e.g. hi.wikipedia.org, bn.wikipedia.org, ar.wikipedia.org)
  if (shortLang !== "en") {
    const nativeHit = await queryWikipediaBySubdomain(shortLang, topic);
    if (nativeHit) return nativeHit;
  }

  // 2. Try English Wikipedia (translating topic to English if needed) & translate answer back to user's language
  const englishTopic =
    shortLang !== "en" ? await translateText(topic, "en-IN") : topic;
  const enHit = await queryWikipediaBySubdomain("en", englishTopic);
  if (enHit) {
    if (shortLang === "en") return enHit;
    const [tTitle, tSummary] = await translateArray(
      [enHit.title, enHit.summary],
      language
    );
    return { title: tTitle, summary: tSummary, url: enHit.url };
  }

  // 3. DuckDuckGo Instant Answer fallback + translation
  try {
    const ddgRes = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(
        englishTopic
      )}&format=json&no_html=1&skip_disambig=1`,
      { signal: AbortSignal.timeout(3500) }
    );
    if (ddgRes.ok) {
      const ddg = await ddgRes.json();
      const text = ddg?.AbstractText || ddg?.Answer;
      if (text) {
        const title = ddg?.Heading || englishTopic;
        if (shortLang === "en") {
          return { title, summary: String(text), url: ddg?.AbstractURL || undefined };
        }
        const [tTitle, tSummary] = await translateArray(
          [title, String(text)],
          language
        );
        return { title: tTitle, summary: tSummary, url: ddg?.AbstractURL || undefined };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export async function buildDynamicTopicLesson(
  userQuery: string,
  language: LanguageCode
): Promise<{ reply: string; actionCard?: ChatMessage["actionCard"] } | null> {
  const info = await fetchDynamicTopicSummary(userQuery, language);
  if (!info) return null;

  const shortLang = getShortLang(language);
  const rawTip = `Ask your child to explain "${info.title}" back to you in 2 simple sentences using an example from home.`;
  const rawSubject = "Knowledge & Learning";

  const [parentTip, subject] =
    shortLang === "en"
      ? [rawTip, rawSubject]
      : await translateArray([rawTip, rawSubject], language);

  const lesson: KidsLessonCard = {
    title: info.title,
    ageGroup: "6-8",
    subject,
    storyOrExplanation: info.summary,
    parentTip,
  };

  return {
    reply: `${info.title}\n\n${info.summary}`,
    actionCard: {
      type: "kids",
      kidsLesson: lesson,
    },
  };
}
