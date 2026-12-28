import { createOpenAI } from "@ai-sdk/openai";
import { streamText, type LanguageModel } from "ai";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";

export const maxDuration = 30;

const MODEL_CHAIN = [
  "meta-llama/llama-3.2-3b-instruct:free", // primary — fast inline completion
  "google/gemma-2-9b-it:free", // fallback 1
  "microsoft/phi-3-mini-128k-instruct:free", // fallback 2
] as const;

const openrouter = createOpenAI({
  baseURL: process.env.OPENROUTER_BASE_URL!,
  apiKey: process.env.OPENROUTER_API_KEY!,
  headers: {
    "HTTP-Referer": process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000",
    "X-Title": "FlynnSphere Notes",
  },
});

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { prompt, context } = await req.json();
  let lastError: unknown;

  for (const modelId of MODEL_CHAIN) {
    try {
      const model = openrouter.chat(modelId) as unknown as LanguageModel;

      const result = await streamText({
        model,
        system: `You are a helpful AI writing assistant embedded in a note-taking app.
        Your goal is to help the user complete their sentences or paragraphs based on the context provided.
        Keep your suggestions concise, relevant, and in the same tone as the user's writing.
        Do not repeat the user's input. Just provide the continuation.
        Be creative but stay on topic.`,
        prompt: `Context: ${context}\n\nUser wrote: ${prompt}\n\nContinue writing:`,
        temperature: 0.7,
      });

      return result.toTextStreamResponse();
    } catch (error: any) {
      lastError = error;
      // Fail fast on auth errors — no point trying other models
      if (error?.status === 401 || error?.status === 403) break;
      console.warn(`[OpenRouter] model "${modelId}" failed:`, error?.message);
    }
  }

  return new Response(
    JSON.stringify({
      error: "AI completion temporarily unavailable",
      details: String(lastError),
    }),
    { status: 502, headers: { "Content-Type": "application/json" } },
  );
}
