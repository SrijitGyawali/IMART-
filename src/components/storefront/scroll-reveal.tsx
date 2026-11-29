"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const TARGETS = [
  ".section-heading",
  ".promo-mosaic > *",
  ".quick-links > *",
  ".category-gallery > *",
  ".shop-product",
  ".local-feature",
  ".service-strip > *",
  ".repair-booking",
  ".journal-grid > *",
  ".brand-wordmarks > *",
  ".review-grid > *",
  ".visit-banner",
  "[data-reveal]",
].join(",");

export function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.getElementById("store-content");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

    const pending = new Set<HTMLElement>();
    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).map(e => e.target as HTMLElement)
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left);
      visible.forEach((el, i) => {
        el.style.setProperty("--reveal-delay", `${Math.min(i, 6) * 70}ms`);
        el.classList.add("is-revealed");
        observer.unobserve(el);
        pending.delete(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    const prepare = () => {
      const fold = window.innerHeight;
      root.querySelectorAll<HTMLElement>(TARGETS).forEach(el => {
        if (el.dataset.revealReady) return;
        el.dataset.revealReady = "1";
        if (el.getBoundingClientRect().top < fold) return;
        el.classList.add("reveal-target");
        pending.add(el);
        observer.observe(el);
      });
    };

    prepare();
    const mutations = new MutationObserver(() => prepare());
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      pending.forEach(el => el.classList.add("is-revealed"));
    };
  }, [pathname]);

  return null;
}
