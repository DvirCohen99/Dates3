export interface Env {
  CEREBRAS_KEY: string;
  GROQ_KEY: string;
  GOOGLE_AI_KEY: string;
  OPENROUTER_KEY: string;
}

export interface ProviderConfig {
  name: string;
  baseUrl: string;
  model: string;
  key: string;
  extraHeaders?: Record<string, string>;
}

export function getProviders(env: Env): ProviderConfig[] {
  const all: ProviderConfig[] = [
    {
      name: "Cerebras",
      baseUrl: "https://api.cerebras.ai/v1",
      model: "llama-3.3-70b",
      key: env.CEREBRAS_KEY ?? "",
    },
    {
      name: "Groq",
      baseUrl: "https://api.groq.com/openai/v1",
      model: "llama-3.3-70b-versatile",
      key: env.GROQ_KEY ?? "",
    },
    {
      // Uses Google AI Studio's OpenAI-compatible endpoint — same SSE format, no transform needed.
      // Docs: https://ai.google.dev/gemini-api/docs/openai
      name: "Google",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
      model: "gemini-2.5-flash",
      key: env.GOOGLE_AI_KEY ?? "",
    },
    {
      name: "OpenRouter",
      baseUrl: "https://openrouter.ai/api/v1",
      model: "meta-llama/llama-3.3-70b-instruct:free",
      key: env.OPENROUTER_KEY ?? "",
      extraHeaders: {
        "HTTP-Referer": "https://datenight.app",
        "X-Title": "DateNight Israel",
      },
    },
  ];
  return all.filter((p) => p.key.length > 0);
}

/** Status codes that mean "this provider is unavailable right now — try the next one". */
export function shouldFallback(status: number): boolean {
  return status === 429 || status === 401 || status === 403 || status >= 500;
}
