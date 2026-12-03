import { z } from "zod";
import { getVisibleProducts } from "@/lib/product-visibility";
import { buildKnowledge, examples, systemPrompt } from "@/lib/chat/knowledge";

export const dynamic = "force-dynamic";

/**
 * Chat assistant backend. Passes the visitor's conversation to the self-hosted model (deploy/chat-llm, a
 * llama.cpp server on Cloud Run) with the site's facts as the system prompt, and streams the reply back as
 * plain text. Nothing is stored or logged: the conversation lives only in the visitor's browser tab.
 *
 * CHAT_LLM_URL: base URL of the model service. CHAT_LLM_KEY: its shared API key. Without them the
 * route answers 503 and the widget says the assistant is unavailable.
 */

const REMINDER =
  "Assistant rule: answer only about Invicly using the facts, in the language of the question. For anything else, such as writing code or general knowledge, politely decline and point to /contact/.";
const MAX_TURNS = 6; // only the latest messages reach the model, which keeps the prompt small on CPU
const schema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(40)
    .refine((m) => m[m.length - 1].role === "user"),
});

// Best-effort limit per server instance: 20 messages per 10 minutes per IP.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 20;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > LIMIT;
}

const fail = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const base = process.env.CHAT_LLM_URL?.replace(/\/+$/, "");
  const key = process.env.CHAT_LLM_KEY;
  if (!base || !key) return fail(503, "The assistant is not available right now. Please use the contact form.");

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return fail(400, "The message could not be read. Please try again.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return fail(400, "Please keep messages under 2,000 characters and try again.");

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (limited(ip)) return fail(429, "You have sent a lot of messages in a short time. Please wait a few minutes, or use the contact form.");

  const system = systemPrompt(buildKnowledge(await getVisibleProducts()));
  // Small models weigh the latest text most, so the scope rule is repeated next to the visitor's question.
  const recent = parsed.data.messages.slice(-MAX_TURNS);
  const last = recent[recent.length - 1];
  const messages = [
    { role: "system", content: system },
    ...examples,
    ...recent.slice(0, -1),
    { role: "user", content: `${last.content}\n\n(${REMINDER})` },
  ];

  // Cold starts of the model service take 10–30 s, so allow a generous wait; stop if the visitor leaves.
  const signal = AbortSignal.any([req.signal, AbortSignal.timeout(90_000)]);
  let upstream: Response;
  try {
    upstream = await fetch(`${base}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        messages,
        stream: true,
        temperature: 0.3,
        max_tokens: 350,
        cache_prompt: true,
        chat_template_kwargs: { enable_thinking: false },
      }),
      signal,
    });
  } catch (err) {
    const e = err as { name?: string; cause?: { code?: string } };
    if (req.signal.aborted) return fail(499, "Cancelled.");
    console.error("chat: model service unreachable", e.cause?.code ?? e.name);
    return e.name === "TimeoutError"
      ? fail(504, "The assistant took too long to answer. Please try again in a moment.")
      : fail(502, "The assistant could not answer just now. Please try again, or use the contact form.");
  }
  if (!upstream.ok || !upstream.body) {
    console.error("chat: model service answered", upstream.status);
    return fail(502, "The assistant could not answer just now. Please try again, or use the contact form.");
  }

  return new Response(toText(upstream.body), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}

/** Turns the OpenAI-style event stream into the reply text alone. */
function toText(body: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  return body.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        buffer += decoder.decode(chunk, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const data = line.startsWith("data:") ? line.slice(5).trim() : "";
          if (!data || data === "[DONE]") continue;
          try {
            const text = JSON.parse(data).choices?.[0]?.delta?.content;
            if (typeof text === "string" && text) controller.enqueue(encoder.encode(text));
          } catch {
            // ignore keep-alives and partial lines
          }
        }
      },
    }),
  );
}
