"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { IPHONE_MODELS } from "@/lib/iphone-models";
import { colourSwatch } from "@/lib/iphone-catalog";
import { compareOptions, optionHeading } from "@/lib/product-options";

interface VariantOption {
  slug: string;
  color: string;
  storage: string;
  model?: string;
}

const modelOrder = (model: string) => (IPHONE_MODELS as readonly string[]).indexOf(model);

export function VariantPicker({
  options,
  currentColor,
  currentStorage,
  currentModel = "",
  colourHeading = "Choose Colour",
}: {
  options: VariantOption[];
  currentColor: string;
  currentStorage: string;
  currentModel?: string;
  colourHeading?: string;
}) {
  const router = useRouter();
  const sameModel = (o: VariantOption) => !currentModel || !o.model || o.model === currentModel;
  const models = Array.from(new Set(options.map((o) => o.model ?? "").filter(Boolean)))
    .sort((a, b) => modelOrder(b) - modelOrder(a) || a.localeCompare(b));
  const scoped = options.filter(sameModel);
  const colors = Array.from(new Set(scoped.map((o) => o.color).filter(Boolean)));
  const storages = Array.from(new Set(scoped.map((o) => o.storage).filter(Boolean))).sort(compareOptions);
  const exact = (color: string, storage: string) => scoped.find((o) => o.color === color && o.storage === storage);
  const nearest = (color: string, storage: string) =>
    exact(color, storage)?.slug ?? scoped.find((o) => o.color === color)?.slug ?? scoped.find((o) => o.storage === storage)?.slug;

  return (
    <div className="variant-picker">
      {models.length > 1 && (
        <div className="variant-group">
          <label htmlFor="variant-model" className="variant-heading">
            Choose iPhone model <span>{models.length} models available</span>
          </label>
          <select
            id="variant-model"
            value={currentModel}
            onChange={(e) => {
              const matches = options.filter((o) => o.model === e.target.value);
              const slug = (matches.find((o) => o.color === currentColor) ?? matches[0])?.slug;
              if (slug) router.push(`/products/${slug}`);
            }}
            className="variant-select"
          >
            {models.map((model) => <option key={model} value={model}>{model}</option>)}
          </select>
        </div>
      )}

      {colors.length > 1 && (
        <div className="variant-group">
          <p className="variant-heading">{colourHeading} <span>{currentColor}</span></p>
          <div className="variant-swatches">
            {colors.map((color) => {
              const slug = nearest(color, currentStorage);
              const active = color === currentColor;
              const available = Boolean(exact(color, currentStorage));
              return (
                <Link key={color} href={slug ? `/products/${slug}` : "#"} scroll={false}
                  aria-label={`${color}${available ? "" : " (in another option)"}`} aria-current={active ? "true" : undefined} title={color}
                  className="variant-swatch" data-active={active ? "" : undefined} data-unavailable={available ? undefined : ""}>
                  <span style={{ background: colourSwatch(color) }} />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {storages.length > 1 && (
        <div className="variant-group">
          <p className="variant-heading">{optionHeading(storages)}</p>
          <div className="variant-chips">
            {storages.map((storage) => {
              const slug = nearest(currentColor, storage);
              const active = storage === currentStorage;
              const available = Boolean(exact(currentColor, storage));
              return (
                <Link key={storage} href={slug ? `/products/${slug}` : "#"} scroll={false}
                  aria-current={active ? "true" : undefined} className="variant-chip"
                  data-active={active ? "" : undefined} data-unavailable={available ? undefined : ""}>
                  {active && <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>}
                  {storage}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
