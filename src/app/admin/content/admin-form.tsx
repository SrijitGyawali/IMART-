"use client";

import { useActionState } from "react";

export function StorefrontAdminForm({
  action,
  editing,
  children,
}: {
  action: (previous: string, form: FormData) => Promise<string>;
  editing: boolean;
  children: React.ReactNode;
}) {
  const [message, formAction, pending] = useActionState(action, "");

  return (
    <form
      action={formAction}
      onReset={(event) => event.preventDefault()}
      className="mt-6 space-y-5 rounded-2xl border border-border bg-bg p-4 sm:p-6"
    >
      <fieldset disabled={pending} className="space-y-5">
        {children}
        {message && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{message}</p>}
        <button
          type="submit"
          className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        {editing && (
          <details className="text-sm">
            <summary className="w-fit cursor-pointer text-muted">Delete entry</summary>
            <button
              type="submit"
              name="intent"
              value="delete"
              formNoValidate
              className="mt-2 rounded-full border border-red-500 px-4 py-1.5 text-red-700 dark:text-red-300"
            >
              Permanently delete
            </button>
          </details>
        )}
      </fieldset>
    </form>
  );
}
