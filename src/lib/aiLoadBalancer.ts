export type AIProvider = "groq" | "gemini" | "openai";

export interface PoolEndpoint {
  id: string;
  provider: AIProvider;
  model: string;
  apiKey: string;
  maskedKey: string;
  requests: number;
  successes: number;
  failures: number;
  avgLatencyMs: number;
  cooldownUntil: number;
}

const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile",
];

// Persist pools across hot-reloads in the same Node worker
const globalForLb = globalThis as unknown as {
  __homesathiLbState?: {
    rrCursor: number;
    totalDispatched: number;
    cooldownMap: Map<string, number>;
    statsMap: Map<
      string,
      { requests: number; successes: number; failures: number; totalMs: number }
    >;
  };
};

if (!globalForLb.__homesathiLbState) {
  globalForLb.__homesathiLbState = {
    rrCursor: 0,
    totalDispatched: 0,
    cooldownMap: new Map(),
    statsMap: new Map(),
  };
}

const lbState = globalForLb.__homesathiLbState;

function splitKeys(csv?: string, single?: string): string[] {
  const list = [
    ...(csv ? csv.split(",") : []),
    ...(single ? [single] : []),
  ]
    .map((k) => k.trim())
    .filter(Boolean);
  return Array.from(new Set(list));
}

function maskKey(k: string): string {
  if (k.length <= 10) return "***";
  return `${k.slice(0, 6)}...${k.slice(-4)}`;
}

export function getConfiguredEndpoints(customApiKey?: string): PoolEndpoint[] {
  const endpoints: PoolEndpoint[] = [];
  const custom = (customApiKey || "").trim();

  const groqKeys = splitKeys(
    process.env.GROQ_API_KEYS,
    custom.startsWith("gsk_") ? custom : process.env.GROQ_API_KEY
  );
  const geminiKeys = splitKeys(
    process.env.GEMINI_API_KEYS,
    custom && !custom.startsWith("gsk_") && !custom.startsWith("sk-")
      ? custom
      : process.env.GEMINI_API_KEY
  );
  const openaiKeys = splitKeys(
    process.env.OPENAI_API_KEYS,
    custom.startsWith("sk-") ? custom : process.env.OPENAI_API_KEY
  );

  // Add Groq endpoints across keys & models
  for (const key of groqKeys) {
    for (const model of GROQ_MODELS) {
      const id = `groq:${maskKey(key)}:${model}`;
      const st = lbState.statsMap.get(id) || {
        requests: 0,
        successes: 0,
        failures: 0,
        totalMs: 0,
      };
      endpoints.push({
        id,
        provider: "groq",
        model,
        apiKey: key,
        maskedKey: maskKey(key),
        requests: st.requests,
        successes: st.successes,
        failures: st.failures,
        avgLatencyMs: st.successes > 0 ? Math.round(st.totalMs / st.successes) : 0,
        cooldownUntil: lbState.cooldownMap.get(id) || 0,
      });
    }
  }

  for (const key of geminiKeys) {
    const id = `gemini:${maskKey(key)}:gemini-2.5-flash`;
    const st = lbState.statsMap.get(id) || {
      requests: 0,
      successes: 0,
      failures: 0,
      totalMs: 0,
    };
    endpoints.push({
      id,
      provider: "gemini",
      model: "gemini-2.5-flash",
      apiKey: key,
      maskedKey: maskKey(key),
      requests: st.requests,
      successes: st.successes,
      failures: st.failures,
      avgLatencyMs: st.successes > 0 ? Math.round(st.totalMs / st.successes) : 0,
      cooldownUntil: lbState.cooldownMap.get(id) || 0,
    });
  }

  for (const key of openaiKeys) {
    const id = `openai:${maskKey(key)}:gpt-4o-mini`;
    const st = lbState.statsMap.get(id) || {
      requests: 0,
      successes: 0,
      failures: 0,
      totalMs: 0,
    };
    endpoints.push({
      id,
      provider: "openai",
      model: "gpt-4o-mini",
      apiKey: key,
      maskedKey: maskKey(key),
      requests: st.requests,
      successes: st.successes,
      failures: st.failures,
      avgLatencyMs: st.successes > 0 ? Math.round(st.totalMs / st.successes) : 0,
      cooldownUntil: lbState.cooldownMap.get(id) || 0,
    });
  }

  return endpoints;
}

/**
 * Returns healthy endpoints ordered via round-robin across API keys,
 * followed by any cooling-down endpoints as last-resort backup.
 */
export function pickBalancedEndpoints(customApiKey?: string): PoolEndpoint[] {
  const all = getConfiguredEndpoints(customApiKey);
  if (all.length === 0) return [];

  const now = Date.now();
  const healthy = all.filter((e) => e.cooldownUntil <= now);
  const cooling = all.filter((e) => e.cooldownUntil > now);

  lbState.totalDispatched += 1;

  if (healthy.length <= 1) {
    return [...healthy, ...cooling];
  }

  // Round-robin start offset across healthy nodes
  const start = lbState.rrCursor % healthy.length;
  lbState.rrCursor = (lbState.rrCursor + 1) % healthy.length;

  // Prefer rotating across distinct keys first (grouping primary model per key)
  const rotated = [...healthy.slice(start), ...healthy.slice(0, start)];
  return [...rotated, ...cooling];
}

export function recordEndpointSuccess(id: string, latencyMs: number) {
  const cur = lbState.statsMap.get(id) || {
    requests: 0,
    successes: 0,
    failures: 0,
    totalMs: 0,
  };
  cur.requests += 1;
  cur.successes += 1;
  cur.totalMs += latencyMs;
  lbState.statsMap.set(id, cur);
  lbState.cooldownMap.delete(id);
}

export function recordEndpointFailure(id: string, cooldownSeconds = 45) {
  const cur = lbState.statsMap.get(id) || {
    requests: 0,
    successes: 0,
    failures: 0,
    totalMs: 0,
  };
  cur.requests += 1;
  cur.failures += 1;
  lbState.statsMap.set(id, cur);
  lbState.cooldownMap.set(id, Date.now() + cooldownSeconds * 1000);
}

export function getLoadBalancerSnapshot() {
  const now = Date.now();
  const endpoints = getConfiguredEndpoints().map((e) => ({
    id: e.id,
    provider: e.provider,
    model: e.model,
    maskedKey: e.maskedKey,
    healthy: e.cooldownUntil <= now,
    requests: e.requests,
    successes: e.successes,
    failures: e.failures,
    avgLatencyMs: e.avgLatencyMs,
  }));

  return {
    strategy: "round-robin + circuit-breaker",
    totalDispatched: lbState.totalDispatched,
    healthyCount: endpoints.filter((e) => e.healthy).length,
    totalEndpoints: endpoints.length,
    endpoints,
  };
}
