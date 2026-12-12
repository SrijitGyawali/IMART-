"use client";

import { useState } from "react";

export function AddOwn({ placeholder, onAdd }: { placeholder: string; onAdd: (value: string) => void }) {
  const [text, setText] = useState("");
  const add = () => { const value = text.replace(/[|,]/g, " ").trim(); if (value) onAdd(value); setText(""); };
  return <span className="flex items-center gap-1">
    <input value={text} maxLength={40} onChange={e => setText(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="w-44 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs outline-none focus:border-accent"
      onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
    <button type="button" className="ops-button" disabled={!text.trim()} onClick={add}>Add</button>
  </span>;
}
