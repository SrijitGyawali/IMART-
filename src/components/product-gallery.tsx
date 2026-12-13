"use client";

import Image from "next/image";
import { useRef } from "react";
import { useGallery } from "./gallery-state";
import { StoreIcon } from "./store-icon";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [selected, setSelected] = useGallery();
  const start = useRef<number | null>(null);
  const count = images.length;
  const go = (step: number) => setSelected(i => (i + step + count) % count);

  return <div>
    <div className="product-gallery-main"
      tabIndex={count > 1 ? 0 : undefined}
      onKeyDown={e => { if (e.key === "ArrowLeft") go(-1); if (e.key === "ArrowRight") go(1); }}
      onPointerDown={e => { start.current = e.clientX; }}
      onPointerUp={e => {
        if (start.current === null || count < 2) return;
        const dx = e.clientX - start.current;
        start.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => { start.current = null; }}>
      {images[selected] ? <Image key={images[selected]} src={images[selected]} alt={name} fill priority sizes="(max-width: 760px) 90vw, 600px" className="object-contain gallery-fade" draggable={false} /> : <div className="product-placeholder"><StoreIcon name="bag" width={60} height={60} /></div>}
      {count > 1 && <>
        <button type="button" className="gallery-arrow gallery-prev" aria-label="Previous image" onPointerDown={e => e.stopPropagation()} onClick={() => go(-1)}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <button type="button" className="gallery-arrow gallery-next" aria-label="Next image" onPointerDown={e => e.stopPropagation()} onClick={() => go(1)}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <span className="gallery-count" aria-live="polite">{selected + 1} / {count}</span>
      </>}
    </div>
    {count > 1 && <div className="product-thumbnails">{images.map((image, index) => <button key={image + index} aria-label={"View product image " + (index + 1)} aria-pressed={selected === index} onClick={() => setSelected(index)}><Image src={image} alt="" fill sizes="75px" className="object-contain" /></button>)}</div>}
  </div>;
}
