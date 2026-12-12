import Image from "next/image";
import Link from "next/link";
import { getHomeCollection, getProductsWithImages, getBrands, getCategories } from "@/lib/queries";
import { getStoreContent } from "@/lib/storefront/content";
import { isSafeStorefrontUrl } from "@/lib/storefront/validation";
import { buyingGuides } from "@/lib/storefront/guides";
import { searchHref } from "@/lib/storefront/navigation";
import { formatPrice } from "@/lib/format";
import { ProductCard, groupDisplayName } from "@/components/product-card";
import { Collections } from "@/components/storefront/collections";
import { StoreIcon } from "@/components/store-icon";
import { nepalDate } from "@/lib/store-notifications";
import { RepairBooking } from "./repairs/booking";

export const revalidate = 60;

export const metadata = { title: "iMart — Apple products in Butwal", description: "Shop iPhone, Mac, iPad, Apple Watch, AirPods and Apple accessories at iMart in Amarpath, Butwal." };

export default async function HomePage() {
  const [products, newest, featured, categories, brands, banners, articles, reviews] = await Promise.all([
    getProductsWithImages(), getHomeCollection(), getHomeCollection(true),
    getCategories({ publishedOnly: true }), getBrands({ publishedOnly: true }), getStoreContent("banner", { limit: 5 }),
    getStoreContent("article", { limit: 3 }), getStoreContent("review", { limit: 3 }),
  ]);
  const inCategory = (...slugs: string[]) => {
    const ids = new Set(categories.filter(c => slugs.includes(c.slug)).map(c => c.id));
    return products.filter(p => p.category_id && ids.has(p.category_id));
  };
  const phones = inCategory("iphone");
  const laptops = inCategory("macbook");
  const accessories = inCategory("chargers", "airpods", "accessories", "cases");
  const phone = phones.find(product => /iphone \d+ pro\b/i.test(product.name) && product.stock > 0) ?? phones.find(product => product.stock > 0) ?? phones[0];
  const selections = [phone ?? products[0], laptops[0] ?? phones.find(product => product.id !== phone?.id) ?? products[1], accessories[0] ?? products[2]];
  const promos = banners.length ? banners.slice(0, 5).map(b => ({ id: b.id, title: b.title, summary: b.summary, image: b.image_url, href: b.link_url || "/products", eyebrow: String(b.metadata.eyebrow || "Discover iMart"), price: null as number | null })) : selections.filter(Boolean).map((p, index) => ({ id: p.id, title: index === 0 ? "Make every day\na little more Pro." : index === 1 ? "Big ideas.\nMeet your upgrade." : "Small essentials.\nA big difference.", summary: groupDisplayName(p), image: p.images[0] || "/renders/hero-fallback.v2.webp", href: "/products/" + p.slug, eyebrow: ["YOUR NEXT CHAPTER", "WORK. CREATE. REPEAT.", "THE EVERYDAY EDIT"][index], price: p.price as number | null }));
  const quick = [
    { label: "MacBook", slug: "macbook" }, { label: "iPad", slug: "ipad" }, { label: "Apple Watch", slug: "apple-watch" }, { label: "AirPods", slug: "airpods" },
    { label: "Chargers", slug: "chargers" }, { label: "Cables", term: "cable" }, { label: "Phone cases", slug: "cases" }, { label: "Adapters", term: "adapter" },
  ];
  const featuredCards = (featured.length ? featured : newest).map(product => <ProductCard key={product.id} product={product} />);
  const newestCards = newest.map(product => <ProductCard key={product.id} product={product} />);
  const guideCards = articles.length ? articles.slice(0, 3).map(a => ({ slug: a.slug, title: a.title, summary: a.summary, image: a.image_url, topic: "The iMart journal" })) : buyingGuides.map((guide, index) => ({ ...guide, image: selections[index]?.images[0] ?? "/renders/hero-fallback.v2.webp" }));
  return <main className="catalogue-home">
    <h1 className="sr-only">iMart — Your next upgrade starts here</h1>
    <section className="store-container promo-mosaic" aria-label="Discover at iMart">{promos.length ? promos.map((promo, index) => <Link key={promo.id + index} href={promo.href} className={"promo-tile promo-tone-" + index % 3}><div className="promo-copy"><span>{promo.eyebrow}</span><h2>{promo.title}</h2><p>{promo.summary}</p>{promo.price !== null && <strong>{formatPrice(promo.price)}</strong>}<span className="promo-shop">Explore now <StoreIcon name="arrow" width={17} /></span></div><div className="promo-art"><Image src={promo.image || "/renders/hero-fallback.v2.webp"} alt={promo.summary || promo.title} fill unoptimized sizes="(max-width: 650px) 90vw, 33vw" loading={index === 0 ? "eager" : "lazy"} /></div></Link>) : <div className="catalogue-intro"><h2>Your next upgrade starts here.</h2><p>Phones, accessories and advice from your local iMart team.</p><Link href="/products" className="store-button">Explore the store →</Link></div>}</section>
    <section className="store-container quick-section"><div className="section-heading compact"><h2>The little things you need.</h2><Link href="/categories">Browse categories →</Link></div><div className="quick-links">{quick.map(({ label, slug, term }) => { const product = slug ? inCategory(slug)[0] : products.find(p => p.name.toLowerCase().includes(term ?? "")); return <Link href={slug ? `/products?category=${slug}` : searchHref(term ?? "")} key={label}>{product?.images[0] ? <Image src={product.images[0]} alt="" width={52} height={52} unoptimized /> : <StoreIcon name={/watch|ipad/i.test(label) ? "phone" : "grid"} width={28} height={28} />}<span>{label}</span></Link>; })}</div></section>
    <section className="store-container category-section"><div className="section-heading"><h2>Shop by category</h2><Link href="/categories">Explore all →</Link></div><div className="category-gallery">{categories.map(category => {
      const product = products.find(p => p.category_id === category.id && p.images[0]);
      const image = category.image_url && isSafeStorefrontUrl(category.image_url, "image") ? category.image_url : product?.images[0];
      return <Link href={"/products?category=" + encodeURIComponent(category.slug)} key={category.id}><div className="category-picture">{image ? <Image src={image} alt="" fill unoptimized sizes="(max-width: 600px) 40vw, 180px" /> : <StoreIcon name="grid" width={40} height={40} />}</div><h3>{category.name}</h3><span>Discover more ↗</span></Link>;
    })}</div></section>
    <section className="store-container featured-section"><div className="section-heading"><div><span className="section-note">Worth a closer look</span><h2>Good tech. Great choices.</h2></div><Link href="/products">Shop all products →</Link></div><Collections featured={featuredCards} newest={newestCards} /></section>
    <section className="store-container local-feature" id="services"><div><span className="section-note">ONLINE CONVENIENCE. LOCAL CONNECTION.</span><h2>A real store.<br />People you can count on.</h2><p>Choosing your next phone? Looking for the right accessory? Drop into iMart in Amarpath, Butwal. Let&apos;s find what works for you.</p><Link className="store-button" href="/locations">Meet us in Butwal <StoreIcon name="arrow" width={17} /></Link></div><div className="local-feature-product">{selections[0] && <Image src={selections[0].images[0] || "/renders/hero-fallback.v2.webp"} alt={groupDisplayName(selections[0])} fill unoptimized sizes="(max-width: 650px) 85vw, 460px" />}<span>Chosen by you.<br />Supported by iMart.</span></div></section>
    <section className="store-container service-strip" aria-label="Shopping with iMart">{[{ icon: "shield" as const, title: "Product clarity", text: "Real prices. Clear specifications." }, { icon: "headset" as const, title: "Local support", text: "People to talk to, before and after." }, { icon: "payment" as const, title: "Pay your way", text: "Cash or QR at checkout." }, { icon: "pin" as const, title: "Pickup or delivery", text: "Choose what works for you." }].map(s => <div key={s.title}><StoreIcon name={s.icon} width={27} height={27} /><div><h3>{s.title}</h3><p>{s.text}</p></div></div>)}</section>
    <RepairBooking earliestDate={nepalDate()} />
    <section className="store-container journal-section"><div className="section-heading"><div><span className="section-note">The iMart journal</span><h2>Know before you buy.</h2></div><Link href="/blogs">All buying guides →</Link></div><div className="journal-grid">{guideCards.map(guide => <Link href={"/blogs/" + guide.slug} key={guide.slug}><div className="journal-image">{guide.image && <Image src={guide.image} alt="" fill unoptimized sizes="(max-width: 650px) 90vw, 380px" />}</div><span>{guide.topic}</span><h3>{guide.title}</h3><p>{guide.summary}</p><strong>Read the guide ↗</strong></Link>)}</div></section>
    {brands.length > 0 && <section className="store-container brand-section"><div className="section-heading compact"><h2>Shop by brand</h2></div><div className="brand-wordmarks">{brands.slice(0, 12).map(brand => <Link key={brand.id} href={"/products?brand=" + encodeURIComponent(brand.slug)}>{brand.name}</Link>)}</div></section>}
    {reviews.length > 0 && <section className="store-container"><div className="section-heading"><h2>From our customers</h2></div><div className="review-grid">{reviews.slice(0, 3).map(review => <blockquote key={review.id}><span aria-label={review.metadata.rating + " out of 5 stars"}>{"★".repeat(Number(review.metadata.rating) || 0)}</span><p>{review.body}</p><cite>{review.title}</cite></blockquote>)}</div></section>}
    <section className="store-container visit-banner" id="visit"><StoreIcon name="pin" width={35} height={35} /><div><h2>See it. Try it. Make it yours.</h2><p>Visit iMart, Amarpath, Butwal.</p></div><Link href="/locations">Find our store <StoreIcon name="arrow" width={18} /></Link></section>
  </main>;
}
