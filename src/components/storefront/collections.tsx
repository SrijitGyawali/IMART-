"use client";
import { useState } from "react";
import { ProductCard } from "@/components/product-card";
import type { Product } from "@/lib/types";
export function Collections({ featured, newest }: { featured: Product[]; newest: Product[] }) {
  const [tab, setTab] = useState<"featured" | "newest">("featured");
  const products = tab === "featured" ? featured : newest;
  return <><div className="collection-tabs" role="tablist" aria-label="Product collections" onKeyDown={event => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault(); const next = tab === "featured" ? "newest" : "featured"; setTab(next);
    event.currentTarget.querySelector<HTMLButtonElement>("#tab-" + next)?.focus();
  }}>{(["featured", "newest"] as const).map(value => <button key={value} type="button" id={"tab-" + value} role="tab" aria-selected={tab === value} aria-controls="collection-products" tabIndex={tab === value ? 0 : -1} onClick={() => setTab(value)}>{value === "featured" ? "Featured picks" : "New arrivals"}</button>)}</div><div id="collection-products" role="tabpanel" aria-labelledby={"tab-" + tab} className="home-products">{products.length ? products.map(product => <ProductCard key={product.id} product={product} />) : <p className="collection-empty">New products are on their way. Contact our team for availability.</p>}</div></>;
}
