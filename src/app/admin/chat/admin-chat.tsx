"use client";

import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react";
import { StoreIcon } from "@/components/store-icon";
import { chatHistoryLimit, chatMessageLimit, type ChatMessage, type ProductDraft } from "@/lib/admin-chat";
import { ProductForm } from "../products/product-form";

type ProductOptions = Pick<ComponentProps<typeof ProductForm>, "categories" | "brands" | "suppliers" | "allProducts">;

const suggestions = [
  "Which published Apple products are in stock?",
  "Show sales for the last 7 days.",
  "Which orders are awaiting confirmation?",
  "Help me add a product.",
];

export function AdminChat({ options }: { options: ProductOptions }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<{ product: ProductDraft; turn: number }>();
  const log = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages, pending]);

  async function send(content: string) {
    const prompt = content.trim();
    if (pending || !prompt) return;
    const next: ChatMessage = { role: "user", content: prompt };
    const history = [...messages, next].slice(-chatHistoryLimit);
    setInput("");
    setError("");
    setMessages(history);
    setPending(true);
    try {
      const response = await fetch("/admin/chat/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      if (response.redirected) throw Error("Your admin session expired. Sign in again to continue.");
      const data: { message?: string; error?: string; draft?: ProductDraft } = await response.json();
      if (!response.ok || !data.message) throw Error(data.error || "Could not get a reply.");
      setMessages([...history, { role: "assistant", content: data.message }]);
      const prepared = data.draft;
      if (prepared && (!draft || window.confirm("Replace the unsaved product draft with the new draft?"))) {
        setDraft({ product: prepared, turn: (draft?.turn ?? 0) + 1 });
      }
    } catch (cause) {
      setMessages(messages);
      setInput(prompt);
      setError(cause instanceof Error ? cause.message : "Could not get a reply.");
    } finally {
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(input);
  }

  function reset() {
    if (draft && !window.confirm("Start a new chat and discard the unsaved product draft?")) return;
    setMessages([]);
    setInput("");
    setError("");
    setDraft(undefined);
    composer.current?.focus();
  }

  return <>
    <section className="rounded-xl border border-border bg-white" aria-label="Admin Chat">
      <div className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-5">
        <span className="flex items-center gap-2 text-sm font-semibold"><StoreIcon name="chat" width={19} /> iMart assistant</span>
        <button type="button" className="ops-button" onClick={reset} disabled={pending || (!messages.length && !input)}>New chat</button>
      </div>
      <div ref={log} role="log" aria-label="Conversation" className="grid max-h-[55dvh] min-h-52 content-start gap-4 overflow-y-auto p-4 sm:p-5">
        {!messages.length && <div className="grid gap-3">
          <p className="text-sm text-muted">Ask about the store, or paste product details from a supplier email to fill in a draft.</p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map(text => <button key={text} type="button" className="ops-button max-w-full text-left" onClick={() => void send(text)}>{text}</button>)}
          </div>
        </div>}
        {messages.map(({ role, content }, index) => (
          <article key={index} className={`max-w-[92%] rounded-lg px-4 py-3 text-sm ${role === "user" ? "justify-self-end bg-[#f6e7ef]" : "justify-self-start bg-surface"}`}>
            <h2 className="mb-1 text-xs font-semibold text-muted">{role === "user" ? "You" : "iMart assistant"}</h2>
            <p className="whitespace-pre-wrap break-words leading-relaxed">{content}</p>
          </article>
        ))}
        {pending && <p role="status" className="text-sm text-muted">Checking your request…</p>}
      </div>
      <form onSubmit={submit} className="grid gap-2 border-t border-border p-4 sm:p-5">
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <label htmlFor="admin-chat-input" className="sr-only">Message iMart assistant</label>
        <textarea ref={composer} id="admin-chat-input" rows={3} maxLength={chatMessageLimit} value={input}
          onChange={event => setInput(event.target.value)} disabled={pending} placeholder="Ask a question or paste product details…"
          className="w-full resize-y rounded-lg border border-border bg-surface p-3 text-sm" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted">Leave customer contact details out of your message.</p>
          <div className="flex flex-wrap gap-2">
            {draft && <a className="ops-button" href="#chat-product-draft">Review draft ↓</a>}
            <button className="ops-button ops-primary" type="submit" disabled={pending || !input.trim()}>Send <StoreIcon name="arrow" width={15} /></button>
          </div>
        </div>
      </form>
    </section>
    {draft && <section className="mt-6 rounded-xl border border-border bg-white p-4 sm:p-6" aria-labelledby="chat-product-draft">
      <div className="ops-page-heading">
        <div>
          <h2 id="chat-product-draft" className="text-xl font-semibold">Product draft</h2>
          <p className="ops-subtitle">Check the suggested details, fill in any blanks, and add photos before saving.</p>
        </div>
      </div>
      <ProductForm key={draft.turn} product={null} draft={draft.product} returnHref="/admin/products?status=draft" {...options} />
    </section>}
  </>;
}
