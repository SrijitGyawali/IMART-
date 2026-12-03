import { IPHONE_MODELS } from "./repairs";

export { IPHONE_MODELS };

export function iphoneSeries(model: string) {
  if (/^iPhone SE/.test(model)) return "iPhone SE";
  if (/^iPhone X/.test(model)) return "iPhone X";
  if (model === "iPhone Air") return "iPhone 17";
  if (model === "iPhone Duo") return "iPhone 18";
  return model.match(/^iPhone \d+/)?.[0] ?? "Other";
}

export const IPHONE_SERIES = IPHONE_MODELS.reduce<{ series: string; models: string[] }[]>((groups, model) => {
  const series = iphoneSeries(model);
  const group = groups.find(g => g.series === series);
  if (group) group.models.push(model);
  else groups.push({ series, models: [model] });
  return groups;
}, []).reverse();

const known = new Set<string>(IPHONE_MODELS);
export const isIphoneModel = (value: unknown): value is string => typeof value === "string" && known.has(value);

export const modelSlug = (model: string) =>
  model.toLowerCase().replace(/\(([^)]*)\)/g, "$1").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const modelCode = (model: string) => modelSlug(model).replace(/^iphone-/, "").toUpperCase();

export function listingName(baseName: string, model: string) {
  return `${baseName.trim()} for ${model}`;
}
