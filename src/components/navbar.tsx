"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { useCart } from "@/components/cart-provider";
import { departments, searchHref, whatsappUrl } from "@/lib/storefront/navigation";
import { StoreIcon } from "./store-icon";
import { StoreSearch } from "./store-search";
import { MegaMenuBackdrop, MegaMenuPanel, MegaMenuTriggers, useMegaMenu } from "./mega-menu";

export function Navbar() {
  const { count, hydrated } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const mega = useMegaMenu();
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const contact = whatsappUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);
  const closeMenus = () => {
    nav.current?.querySelectorAll("details[open]").forEach(el => el.removeAttribute("open"));
    setMenuOpen(false);
    mega.close();
  };
  return <>
    <div className="store-topbar"><div className="store-container"><span>Your next upgrade. Your neighbourhood store.</span><div><Link href="/categories">What we sell</Link><Link href="/locations">Our store</Link><Link href="/emi-calculator">EMI calculator</Link></div></div></div>
    <MegaMenuBackdrop open={mega.open !== null} onLeave={mega.closeSoon} onClose={mega.close} />
    <header className="store-header">
      <div className="store-container store-header-main">
        <Link href="/" className="store-logo" aria-label="iMart home"><Image src="/brand/imart-wordmark.png" alt="iMart" width={483} height={160} className="logo-mark" priority={true} /><span className="logo-caption">Think Apple. Think iMart.</span></Link>
        <StoreSearch />
        <div className="header-actions">
          <Link className="header-help" href="/contact"><StoreIcon name="headset" width={25} /><span><small>Here to help</small><strong>Talk to iMart</strong></span></Link>
          <Link href="/cart" className="header-cart" aria-label={"Shopping bag" + (hydrated ? ", " + count + " items" : "")}><StoreIcon name="bag" width={25} /><span className="cart-count">{hydrated ? count : 0}</span></Link>
          <button ref={toggle} className="mobile-menu-toggle" aria-expanded={menuOpen} aria-controls="store-navigation" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => { if (menuOpen) closeMenus(); else setMenuOpen(true); }}><StoreIcon name={menuOpen ? "close" : "menu"} /></button>
        </div>
      </div>
      <nav ref={nav} id="store-navigation" aria-label="Main navigation" className={"store-navigation " + (menuOpen ? "is-open" : "")}
        onKeyDown={event => { if (event.key === "Escape") { const details = (event.target as HTMLElement).closest("details"); closeMenus(); if (menuOpen) toggle.current?.focus(); else details?.querySelector("summary")?.focus(); } }}
        onBlur={event => { const next = event.relatedTarget as Node | null; if (!event.currentTarget.contains(next) && next !== toggle.current && !document.getElementById("mega-panel")?.contains(next)) closeMenus(); }}
        onClick={event => { if ((event.target as HTMLElement).closest("a")) closeMenus(); }}>
        <div className="store-container">
          <Link href="/products" className="browse-all"><StoreIcon name="grid" width={17} /> All products</Link>
          <MegaMenuTriggers open={mega.open} onOpen={mega.openSoon} onToggle={mega.toggle} onLeave={mega.closeSoon} />
          {departments.map(department => <details className="department" key={department.name} onToggle={event => {
            if (!event.currentTarget.open) return;
            const current = event.currentTarget;
            nav.current?.querySelectorAll("details[open]").forEach(el => { if (el !== current) el.removeAttribute("open"); });
          }}><summary>{department.name}<StoreIcon name="down" width={13} /></summary><div className="department-menu"><p>Explore {department.name}</p>{department.items.map(([name, term]) => <Link key={name} href={searchHref(term)}>{name}<StoreIcon name="chevron" width={12} /></Link>)}<Link href="/categories" className="department-all">Browse every category →</Link></div></details>)}
          <Link href="/brands">Brands</Link><Link href="/#book-repair">Book a repair</Link><Link href="/blogs">Buying guides</Link><Link href="/sale" className="sale-nav">On sale</Link>
        </div>
      </nav>
      <MegaMenuPanel open={mega.open} onKeep={mega.keep} onLeave={mega.closeSoon} onClose={mega.close} />
    </header>
    {contact && <a className="contact-float" href={contact} target="_blank" rel="noopener noreferrer" aria-label="Chat with iMart on WhatsApp"><StoreIcon name="headset" width={21} /><span>Chat with us</span></a>}
  </>;
}
