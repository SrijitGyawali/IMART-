"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { megaMenus, searchHref, type MegaMenuName } from "@/lib/storefront/navigation";
import { StoreIcon } from "./store-icon";

const names = Object.keys(megaMenus) as MegaMenuName[];
const OPEN_DELAY = 110;
const CLOSE_DELAY = 220;

export function MegaMenuTriggers({ open, onOpen, onToggle, onLeave }: {
  open: MegaMenuName | null;
  onOpen: (name: MegaMenuName) => void;
  onToggle: (name: MegaMenuName) => void;
  onLeave: () => void;
}) {
  return names.map(name => <button key={name} type="button" className="mega-trigger" aria-expanded={open === name} aria-controls="mega-panel"
    data-active={open === name ? "" : undefined}
    onPointerEnter={event => { if (event.pointerType === "mouse") onOpen(name); }}
    onPointerLeave={event => { if (event.pointerType === "mouse") onLeave(); }}
    onClick={() => onToggle(name)}>
    {name}<StoreIcon name="down" width={12} />
  </button>);
}

export function useMegaMenu() {
  const [open, setOpen] = useState<MegaMenuName | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const clear = () => window.clearTimeout(timer.current);
  return {
    open,
    openSoon: (name: MegaMenuName) => { clear(); timer.current = window.setTimeout(() => setOpen(name), open ? 0 : OPEN_DELAY); },
    toggle: (name: MegaMenuName) => { clear(); setOpen(current => (current === name ? null : name)); },
    closeSoon: () => { clear(); timer.current = window.setTimeout(() => setOpen(null), CLOSE_DELAY); },
    keep: clear,
    close: () => { clear(); setOpen(null); },
  };
}

export function MegaMenuPanel({ open, onKeep, onLeave, onClose }: {
  open: MegaMenuName | null;
  onKeep: () => void;
  onLeave: () => void;
  onClose: () => void;
}) {
  const content = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [shown, setShown] = useState<MegaMenuName | null>(open);
  if (open && open !== shown) setShown(open);

  useLayoutEffect(() => {
    if (!content.current) return;
    const measure = () => setHeight(open ? content.current?.scrollHeight ?? 0 : 0);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content.current);
    return () => observer.disconnect();
  }, [open, shown]);

  const menu = shown ? megaMenus[shown] : null;
  return <div id="mega-panel" className="mega-panel" data-open={open ? "" : undefined} style={{ height }}
      onPointerEnter={onKeep} onPointerLeave={event => { if (event.pointerType === "mouse") onLeave(); }}
      onClick={event => { if ((event.target as HTMLElement).closest("a")) onClose(); }}
      onKeyDown={event => { if (event.key === "Escape") { onClose(); document.querySelector<HTMLElement>(".mega-trigger[aria-expanded='true']")?.focus(); } }}
      onBlur={event => { const next = event.relatedTarget as Node | null; if (next && !event.currentTarget.contains(next) && !(next as HTMLElement).closest?.(".mega-trigger")) onClose(); }}
      aria-hidden={!open} inert={!open}>
      <div ref={content} className="mega-content">
        {menu && <div key={shown} className="store-container mega-grid">
          <div className="mega-primary">
            <p className="mega-heading" style={{ "--i": 0 } as React.CSSProperties}>{menu.title}</p>
            {menu.primary.map(([label, term], i) => <Link key={label} href={searchHref(term)} style={{ "--i": i + 1 } as React.CSSProperties}>{label}</Link>)}
          </div>
          {menu.columns.map((column, c) => <div key={column.title} className="mega-column">
            <p className="mega-heading" style={{ "--i": c + 1 } as React.CSSProperties}>{column.title}</p>
            {column.links.map(([label, href], i) => <Link key={label} href={href} style={{ "--i": c + i + 2 } as React.CSSProperties}>{label}</Link>)}
          </div>)}
        </div>}
      </div>
    </div>;
}

export function MegaMenuBackdrop({ open, onLeave, onClose }: { open: boolean; onLeave: () => void; onClose: () => void }) {
  return <div className="mega-backdrop" data-open={open ? "" : undefined} aria-hidden="true" onPointerEnter={onLeave} onClick={onClose} />;
}
