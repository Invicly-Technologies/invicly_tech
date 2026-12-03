"use client";

import Link from "next/link";
import { Fragment, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

type Msg = { role: "user" | "assistant"; content: string };

const SUGGESTIONS = ["What services do you offer?", "How does pricing work?", "What products do you make?", "Can you build an Android app?"];
const SLOW_MS = 4000;

/**
 * Chat assistant for visitors' questions, answered by a small self-hosted model from the site's own facts
 * (see src/app/api/chat/route.ts). The conversation lives only in this component's state: it is never saved
 * and is gone when the tab is closed or reloaded. Rendered by the (brand) layout, so it survives navigation.
 */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  // Phones get a full-screen panel: lock the page behind it (on <html>, not <body>, see CLAUDE.md).
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const root = document.documentElement;
    const phone = window.matchMedia("(max-width: 639px)").matches;
    const prev = root.style.overflow;
    if (phone) root.style.overflow = "hidden";
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      root.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const el = logRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, error, slow]);

  useEffect(() => () => abortRef.current?.abort(), []);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => launcherRef.current?.focus());
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    const history: Msg[] = [...messages.filter((m) => m.content), { role: "user", content: question }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setError(null);
    setBusy(true);
    setSlow(false);
    const slowTimer = setTimeout(() => setSlow(true), SLOW_MS);
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    let reply = "";
    try {
      const res = await fetch("/api/chat/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "The assistant could not answer just now. Please try again.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        clearTimeout(slowTimer);
        setSlow(false);
        setMessages([...history, { role: "assistant", content: reply.trimStart() }]);
      }
      if (!reply.trim()) throw new Error("The assistant did not answer. Please try again.");
    } catch (err) {
      if (!ctrl.signal.aborted) setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      if (!reply.trim()) setMessages(history);
    } finally {
      clearTimeout(slowTimer);
      setSlow(false);
      setBusy(false);
      abortRef.current = null;
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) abortRef.current?.abort();
    else void send(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  }

  function clear() {
    abortRef.current?.abort();
    setMessages([]);
    setError(null);
    inputRef.current?.focus();
  }

  // On phones the panel covers the page, so following a link closes it.
  const onNavigate = () => {
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  };

  return (
    <>
      {!open && (
        <button
          ref={launcherRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="iv-btn iv-btn-primary fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-4 z-30 !min-h-12 !px-4 sm:bottom-6 sm:right-6"
        >
          <ChatIcon />
          Ask us
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-labelledby={titleId}
          className="fixed inset-0 z-[60] flex flex-col bg-iv-paper pb-[env(safe-area-inset-bottom)] sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100dvh-3rem))] sm:w-[400px] sm:overflow-hidden sm:rounded-[10px] sm:border sm:border-iv-line-strong sm:pb-0"
        >
          <div className="flex items-center justify-between gap-2 border-b border-iv-line py-2 pl-5 pr-2">
            <div className="min-w-0">
              <p className="iv-label !text-[11px]">Assistant</p>
              <h2 id={titleId} className="text-[17px] font-bold leading-tight text-iv-ink">
                Ask about Invicly.
              </h2>
            </div>
            <div className="flex items-center">
              {messages.length > 0 && (
                <button type="button" onClick={clear} className="min-h-11 rounded-[6px] px-3 text-[14px] font-semibold text-iv-text2 hover:bg-iv-stone hover:text-iv-ink">
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={close}
                aria-label="Close the assistant"
                className="grid size-11 place-items-center rounded-[6px] text-iv-text2 hover:bg-iv-stone hover:text-iv-ink"
              >
                <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>
          </div>

          <div ref={logRef} role="log" aria-live="polite" aria-busy={busy} className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
            {messages.length === 0 && (
              <div>
                <p className="text-[15px] leading-relaxed text-iv-text2">
                  Ask about our services, our products or how we work. For a quote, use the{" "}
                  <Link href="/contact/" onClick={onNavigate} className="iv-link">
                    contact form
                  </Link>
                  .
                </p>
                <ul className="mt-5 grid gap-2">
                  {SUGGESTIONS.map((s) => (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => void send(s)}
                        className="min-h-11 w-full rounded-[6px] border border-iv-line-strong px-4 py-2 text-left text-[14px] text-iv-ink transition-colors hover:border-iv-ink"
                      >
                        {s}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {messages.map((m, i) =>
              m.role === "user" ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap break-words rounded-[10px] bg-iv-stone px-4 py-2.5 text-[15px] leading-relaxed text-iv-ink">
                  {m.content}
                </p>
              ) : m.content ? (
                <p key={i} className="max-w-[95%] whitespace-pre-wrap break-words text-[15px] leading-relaxed text-iv-ink">
                  {withLinks(m.content, onNavigate)}
                </p>
              ) : (
                <p key={i} className="text-[14px] text-iv-muted">
                  {slow ? "Starting the assistant. The first reply can take up to 30 seconds." : "Thinking…"}
                </p>
              ),
            )}

            {error && (
              <p role="alert" className="iv-alert rounded-[6px] border px-4 py-3 text-[14px]">
                {error}
              </p>
            )}
          </div>

          <form onSubmit={onSubmit} className="border-t border-iv-line px-4 pb-3 pt-3">
            <div className="flex items-end gap-2">
              <label htmlFor={`${titleId}-q`} className="sr-only">
                Your question
              </label>
              <textarea
                id={`${titleId}-q`}
                ref={inputRef}
                rows={1}
                value={input}
                maxLength={2000}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
                }}
                onKeyDown={onKeyDown}
                placeholder="Type your question"
                className="fld min-h-11 flex-1 resize-none px-3 py-2.5 text-[16px] leading-snug outline-none"
              />
              <button
                type="submit"
                disabled={!busy && !input.trim()}
                className="iv-btn iv-btn-primary !min-h-11 shrink-0 !px-4 disabled:opacity-50"
              >
                {busy ? "Stop" : "Send"}
              </button>
            </div>
            <p className="mt-2 text-[12px] text-iv-muted">Answers come from an AI model and can be wrong. Nothing you type is saved.</p>
          </form>
        </div>
      )}
    </>
  );
}

const PAGE = /(https:\/\/[a-z0-9.-]*invicly\.com[^\s)]*|\/(?:services|products|contact|about|learn|blog|work)\/[a-z0-9-/]*)/gi;

/** Makes site paths and invicly.com URLs in a reply clickable. Trailing punctuation stays outside the link. */
function withLinks(text: string, onNavigate: () => void): ReactNode {
  return text.split(PAGE).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    const [, href, tail] = part.match(/^(.*?)([.,;:!?]*)$/) ?? [part, part, ""];
    const link = href.startsWith("/") ? (
      <Link href={href} onClick={onNavigate} className="iv-link !inline">
        {href}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noopener noreferrer" className="iv-link !inline">
        {href.replace(/^https:\/\//, "").replace(/\/$/, "")} ↗
      </a>
    );
    return (
      <Fragment key={i}>
        {link}
        {tail}
      </Fragment>
    );
  });
}

function ChatIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  );
}
