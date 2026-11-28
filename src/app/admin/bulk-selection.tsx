"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { selectionLimit, type BulkResult } from "@/lib/admin-selection";

export function useBulkSelection(ids: string[]) {
  const router = useRouter();
  const [selecting, setSelecting] = useState(false);
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean }>();
  const [pending, startTransition] = useTransition();
  const selected = ids.filter(id => checked.has(id));

  function toggleMode() {
    setSelecting(!selecting);
    setChecked(new Set());
    setFeedback(undefined);
  }

  function toggle(id: string) {
    setChecked(previous => {
      const next = new Set(previous);
      if (!next.delete(id) && next.size < selectionLimit) next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setChecked(new Set(selected.length === ids.length ? [] : ids.slice(0, selectionLimit)));
  }

  function apply(
    action: (ids: string[]) => Promise<BulkResult>,
    describe: (changed: number, requested: number) => string,
    confirmation?: string,
    targets = selected,
  ) {
    if (!targets.length || pending || (confirmation && !window.confirm(confirmation))) return;
    setFeedback(undefined);
    startTransition(async () => {
      try {
        const result = await action(targets);
        if (!result.ok) {
          setFeedback({ error: true, text: result.error });
          return;
        }
        setChecked(new Set());
        setFeedback({ text: describe(result.changed, targets.length) });
        router.refresh();
      } catch {
        setFeedback({ error: true, text: "The update could not be confirmed. Refresh before trying again." });
      }
    });
  }

  return { selecting, checked, selected, feedback, pending, toggleMode, toggle, toggleAll, apply };
}

export function SelectionToolbar({
  selection, visibleCount, label, children,
}: {
  selection: ReturnType<typeof useBulkSelection>;
  visibleCount: number;
  label: string;
  children: ReactNode;
}) {
  const { selecting, selected, pending, feedback, toggleMode, toggleAll } = selection;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 p-3" role="group" aria-label={label}>
        <button type="button" className="ops-button" disabled={pending || visibleCount === 0} aria-pressed={selecting} onClick={toggleMode}>
          {selecting ? "Done" : "Select"}
        </button>
        {selecting && visibleCount > 0 && <>
          {visibleCount <= selectionLimit && <button type="button" className="ops-button" disabled={pending} onClick={toggleAll}>
            {selected.length === visibleCount ? "Clear selection" : "Select this page"}
          </button>}
          <span aria-live="polite" className="ops-count">{selected.length} selected</span>
          {children}
        </>}
      </div>
      {feedback && <p role={feedback.error ? "alert" : "status"} className={`px-3 pb-3 text-sm ${feedback.error ? "text-red-700" : "text-emerald-700"}`}>{feedback.text}</p>}
    </>
  );
}
