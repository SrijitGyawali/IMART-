"use client";

import { useEffect, useState } from "react";

export function ColourPhotoInput({ colour, name }: { colour: string; name?: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  return <label className="flex cursor-pointer items-center gap-2">
    <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-dashed border-border bg-surface text-lg text-muted">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : "+"}
    </span>
    <span className="text-xs font-medium text-accent">{preview ? "Change photo" : "Add photo"}</span>
    <input type="file" name={name ?? `colour_image:${colour}`} accept="image/jpeg,image/png,image/webp" className="sr-only"
      aria-label={`Photo for ${colour}`}
      onChange={e => {
        const file = e.target.files?.[0];
        setPreview(file ? URL.createObjectURL(file) : null);
      }} />
  </label>;
}
