"use client";

import { colourSwatch } from "@/lib/iphone-catalog";
import { useGallery } from "./gallery-state";

export function PhoneColourPicker({ model, photos, images }: { model: string; photos: { colour: string; url: string }[]; images: string[] }) {
  const [selected, setSelected] = useGallery();
  const current = photos.find(photo => photo.url === images[selected])?.colour;

  return <div className="variant-picker phone-colours">
    <div className="variant-group" role="group" aria-label={`See this case on your ${model} colour`}>
      <p className="variant-heading">See it on your {model} <span aria-live="polite">{current ?? "Tap your phone colour"}</span></p>
      <div className="variant-swatches">
        {photos.map(({ colour, url }) => <button key={colour} type="button" className="variant-swatch" title={colour}
          aria-label={`${colour} ${model}`} aria-pressed={colour === current} data-active={colour === current ? "" : undefined}
          onClick={() => setSelected(images.indexOf(url))}>
          <span style={{ background: colourSwatch(colour) }} />
        </button>)}
      </div>
    </div>
  </div>;
}
