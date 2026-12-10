import { IPHONE_CATALOG } from "./iphone-catalog";
import { iphoneSeries, isIphoneModel, modelSlug } from "./iphone-models";

export interface PhotoGroup { key: string; models: string[]; colours: string[] }

export const phoneColours = (model: string | null | undefined): string[] => IPHONE_CATALOG[(model ?? "").trim()]?.colours ?? [];

const photoGroupKey = (model: string) => modelSlug([iphoneSeries(model), ...phoneColours(model)].join(" "));

export function photoGroups(models: string[]): PhotoGroup[] {
  const groups = new Map<string, PhotoGroup>();
  for (const model of models.filter(isIphoneModel)) {
    const key = photoGroupKey(model);
    const group = groups.get(key);
    if (group) group.models.push(model);
    else groups.set(key, { key, models: [model], colours: phoneColours(model) });
  }
  return [...groups.values()];
}

export const sharesPhotos = (a: string | null | undefined, b: string | null | undefined) =>
  isIphoneModel(a?.trim()) && isIphoneModel(b?.trim()) && photoGroupKey(a!.trim()) === photoGroupKey(b!.trim());

export const phonePhotoField = (caseColour: string, groupKey: string, phoneColour: string) => `phone_photo:${caseColour}|${groupKey}|${phoneColour}`;

export function phonePhotoList(model: string | null | undefined, photos: Record<string, string> | null | undefined, images: string[]) {
  const entries = Object.entries(photos ?? {}).filter(([, url]) => images.includes(url));
  const order = phoneColours(model);
  const rank = (colour: string) => (order.includes(colour) ? order.indexOf(colour) : order.length);
  return entries.map(([colour, url]) => ({ colour, url })).sort((a, b) => rank(a.colour) - rank(b.colour));
}

export function caseName(baseName: string, model: string, caseColour: string) {
  const base = baseName.trim();
  const named = base.toLowerCase().endsWith(model.toLowerCase()) ? base : `${base} for ${model}`;
  return [named, caseColour].filter(Boolean).join(" ");
}
