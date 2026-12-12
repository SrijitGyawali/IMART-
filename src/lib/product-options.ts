const isCapacity = (value: string) => /^\d+\s*(GB|TB)$/i.test(value.trim());

function numbers(value: string): number[] {
  return [...value.matchAll(/(\d+(?:\.\d+)?)\s*(TB)?/gi)].map(([, n, tb]) => Number(n) * (tb ? 1024 : 1));
}

export function compareOptions(a: string, b: string): number {
  const x = numbers(a), y = numbers(b);
  if (!x.length || !y.length) return y.length - x.length || a.localeCompare(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i];
  return a.length - b.length || a.localeCompare(b);
}

export function optionLabel(value: string | null | undefined): string {
  const v = value ?? "";
  if (/\d\s*mm\b/i.test(v)) return "Size";
  if (/wi-?fi/i.test(v)) return "Storage & connection";
  if (/\/.*\d\s*(GB|TB)/i.test(v)) return "Memory & storage";
  return "Storage";
}

export function optionHeading(values: string[]): string {
  const label = optionLabel(values[0]);
  return `Choose ${label === "Storage" ? "Capacity" : label}`;
}

export function summariseOptions(values: string[]): string {
  const sorted = [...values].sort(compareOptions);
  if (sorted.length < 2) return sorted[0] ?? "";
  return sorted.every(isCapacity) ? `${sorted[0]} – ${sorted[sorted.length - 1]}` : `${sorted.length} options`;
}

function stripSuffix(text: string, suffix: string | null | undefined, join: string) {
  const s = suffix?.trim();
  return s && text.toLowerCase().endsWith(join + s.toLowerCase()) ? text.slice(0, -(s.length + join.length)).trimEnd() : text;
}

export const stripNameSuffix = (name: string, suffix: string | null | undefined) => stripSuffix(name, suffix, " ");
export const stripSlugSuffix = (slug: string, suffix: string | null | undefined) => stripSuffix(slug, suffix, "-");
