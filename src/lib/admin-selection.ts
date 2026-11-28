export const selectionLimit = 50;

export type BulkResult = { ok: true; changed: number } | { ok: false; error: string };

export function normalizeSelection(input: unknown, isId: (value: string) => boolean) {
  if (!Array.isArray(input) || !input.length || input.length > selectionLimit) return null;
  const ids = new Set<string>();
  for (const value of input) {
    if (typeof value !== "string" || !isId(value)) return null;
    ids.add(value.toLowerCase());
  }
  return [...ids];
}
