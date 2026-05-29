import { getProviders, shouldFallback, type Env } from "./providers";

// Origins allowed to call this Worker.
// Capacitor Android/iOS WebView uses "capacitor://localhost".
// Add your deployed PWA domain here once you have one.
const ALLOWED_ORIGINS = new Set([
  "capacitor://localhost",
  "http://localhost",
  "http://localhost:5173",
  "http://localhost:4173",
  "http://localhost:8080",
  "http://localhost:8787",
]);

function corsHeaders(requestOrigin: string | null): Record<string, string> {
  // Reflect the request origin if it's in the allowed list; fall back to Capacitor origin
  // so the APK always works even without an explicit Origin header.
  const origin =
    requestOrigin && ALLOWED_ORIGINS.has(requestOrigin)
      ? requestOrigin
      : "capacitor://localhost";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Expose-Headers": "X-AI-Provider",
    "Access-Control-Max-Age": "86400",
  };
}

interface ChatPayload {
  messages: Array<{ role: string; content: string }>;
  stream?: boolean;
  max_tokens?: number;
  temperature?: number;
}

const PROVIDER_TIMEOUT_MS = 15_000;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = request.headers.get("Origin");
    const cors = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health" && request.method === "GET") {
      const providers = getProviders(env);
      return Response.json(
        { status: "ok", providers: providers.map((p) => p.name) },
        { headers: cors },
      );
    }

    if (url.pathname === "/chat" && request.method === "POST") {
      return handleChat(request, env, cors);
    }

    return new Response("Not Found", { status: 404, headers: cors });
  },
} satisfies ExportedHandler<Env>;

async function handleChat(
  request: Request,
  env: Env,
  cors: Record<string, string>,
): Promise<Response> {
  let payload: ChatPayload;
  try {
    payload = (await request.json()) as ChatPayload;
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400, headers: cors });
  }

  const { messages, stream = true, max_tokens = 1800, temperature = 0.7 } = payload;

  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "messages array is required" }, { status: 400, headers: cors });
  }

  const providers = getProviders(env);
  if (providers.length === 0) {
    return Response.json(
      { error: "No AI providers configured. Set at least one Worker Secret (CEREBRAS_KEY, GROQ_KEY, etc.)." },
      { status: 503, headers: cors },
    );
  }

  for (const provider of providers) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), PROVIDER_TIMEOUT_MS);

    try {
      const upstream = await fetch(`${provider.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${provider.key}`,
          ...provider.extraHeaders,
        },
        body: JSON.stringify({ model: provider.model, messages, stream, max_tokens, temperature }),
        signal: abort.signal,
      });

      clearTimeout(timer);

      if (shouldFallback(upstream.status)) {
        console.warn(`[Gateway] ${provider.name} → ${upstream.status}, trying next provider`);
        continue;
      }

      if (!upstream.ok) {
        // Non-retriable client error (e.g. 400 bad request) — surface it directly.
        const body = await upstream.text();
        console.error(`[Gateway] ${provider.name} non-retriable ${upstream.status}`);
        return new Response(body, {
          status: upstream.status,
          headers: {
            ...cors,
            "Content-Type": upstream.headers.get("Content-Type") ?? "application/json",
            "X-AI-Provider": provider.name,
          },
        });
      }

      // Success — pipe the response body straight through.
      const responseHeaders: Record<string, string> = {
        ...cors,
        "X-AI-Provider": provider.name,
        "Cache-Control": "no-cache, no-transform",
      };
      const ct = upstream.headers.get("Content-Type");
      if (ct) responseHeaders["Content-Type"] = ct;

      return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
    } catch (err) {
      clearTimeout(timer);
      const isTimeout = err instanceof Error && err.name === "AbortError";
      console.warn(
        `[Gateway] ${provider.name} ${isTimeout ? "timed out" : "fetch error"}, trying next`,
        isTimeout ? "" : err,
      );
      continue;
    }
  }

  return Response.json(
    { error: "כל ספקי ה-AI אינם זמינים כרגע. נסה שוב בעוד כמה דקות." },
    { status: 503, headers: cors },
  );
}
