import Image from "next/image";
import Link from "next/link";
import { NewsletterForm } from "@/components/newsletter-form";
import { whatsappUrl } from "@/lib/storefront/navigation";
export function Footer() {
  const contact = whatsappUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER);
  return <footer className="store-footer"><div className="store-container">
    <div className="newsletter-row"><div><h2>A little tech in your inbox.</h2><p>New arrivals, useful guides and updates from iMart.</p></div><NewsletterForm /></div>
    <div className="footer-columns">
      <div className="footer-about"><Link href="/" className="store-logo"><Image src="/brand/imart-wordmark.png" alt="iMart" width={483} height={160} className="logo-mark" priority={false} /><span className="logo-caption">Think Apple. Think iMart.</span></Link><p>The tech you love.<br />The local store you know.</p><span>Amarpath, Butwal<br />Rupandehi, Nepal</span></div>
      <div><h3>Find your next upgrade</h3><Link href="/products?category=iphone">iPhone</Link><Link href="/products?category=macbook">MacBook</Link><Link href="/products?category=ipad">iPad</Link><Link href="/products?category=apple-watch">Apple Watch</Link><Link href="/products?category=airpods">AirPods</Link><Link href="/products?category=accessories">Accessories</Link><Link href="/categories">All categories</Link><Link href="/brands">Shop by brand</Link><Link href="/sale">Current offers</Link></div>
      <div><h3>We&apos;re here to help</h3><Link href="/locations">Visit our store</Link><Link href="/faq">Shopping questions</Link><Link href="/emi-calculator">EMI calculator</Link><Link href="/contact">Contact & repairs</Link><Link href="/cart">Your shopping bag</Link></div>
      <div><h3>Get to know iMart</h3><Link href="/about">Our story</Link><Link href="/blogs">Buying guides</Link><Link href="/contact?topic=business">Business enquiries</Link>{contact && <a href={contact} target="_blank" rel="noopener noreferrer">Chat on WhatsApp ↗</a>}<a href="https://maps.google.com/?q=Amarpath,Butwal" target="_blank" rel="noopener noreferrer">Find us in Butwal ↗</a></div>
    </div>
    <div className="footer-bottom"><p>© {new Date().getFullYear()} iMart. All rights reserved.</p><div><Link href="/p/privacy">Privacy</Link><Link href="/p/shopping-information">Shopping information</Link><Link href="/contact">Returns & support</Link></div><span>Cash · QR payment · Store pickup</span></div>
  </div></footer>;
}
