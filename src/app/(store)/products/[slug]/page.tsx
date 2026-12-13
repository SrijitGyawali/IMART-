import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProductBySlug, getProductGroupSiblings, getRelatedProducts } from "@/lib/queries";
import { formatColors, formatStorage } from "@/lib/format";
import { optionLabel } from "@/lib/product-options";
import { getStoreContent } from "@/lib/storefront/content";
import { AddToCart } from "@/components/add-to-cart";
import { VariantPicker } from "@/components/variant-picker";
import { ProductCard, ProductPrices } from "@/components/product-card";
import { ProductGallery } from "@/components/product-gallery";
import { GalleryProvider } from "@/components/gallery-state";
import { PhoneColourPicker } from "@/components/phone-colour-picker";
import { phonePhotoList } from "@/lib/phone-cases";
import { StoreIcon } from "@/components/store-icon";

export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return { title: product.name, description: product.description.slice(0, 160) };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const [siblings, related, reviews] = await Promise.all([
    product.product_group_id ? getProductGroupSiblings(product.product_group_id, product.id) : [],
    getRelatedProducts(product),
    getStoreContent("review", { productId: product.id, limit: 12 }).catch(() => []),
  ]);
  const variantOptions = siblings.length
    ? [product, ...siblings].map(item => ({ slug: item.slug, color: item.color ?? "", storage: item.storage ?? "", model: item.model ?? "" }))
    : [];
  const phonePhotos = phonePhotoList(product.model, product.phone_photos, product.images);
  const specs = new Map<string, string>();
  for (const [label, value] of [
    ["Model", product.model],
    ["Colour", formatColors(product.color)],
    [optionLabel(product.storage), formatStorage(product.storage)],
    ["RAM", formatStorage(product.ram)],
    ["Warranty", product.warranty_months ? `${product.warranty_months} ${product.warranty_months === 1 ? "month" : "months"}` : ""],
    ...Object.entries(product.specifications ?? {}),
  ] as const) {
    if (typeof value === "string" && value.trim()) specs.set(label, value.trim());
  }

  const inStock = product.stock > 0;
  const cartProduct = { id: product.id, name: product.name, slug: product.slug, price: product.price, images: product.images };
  const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;
  const whatsappHref = whatsapp && /^9\d{9}$/.test(whatsapp)
    ? `https://wa.me/977${whatsapp}?text=${encodeURIComponent(`Hi iMart, I have a question about ${product.name}.`)}`
    : undefined;

  return (
    <main className="store-container">
      <nav className="store-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link><StoreIcon name="chevron" width={11} />
        <Link href="/products">All products</Link><StoreIcon name="chevron" width={11} />
        <span aria-current="page">{product.name}</span>
      </nav>
      <GalleryProvider key={product.id}><div className="product-detail-layout">
        <ProductGallery images={product.images} name={product.name} />
        <div className="product-detail-info">
          <p className={"product-availability " + (inStock ? "" : "unavailable")}>
            {inStock ? "In stock" : "Out of stock"}
          </p>
          <h1>{product.name}</h1>
          <div className="detail-price"><ProductPrices product={product} /></div>
          {variantOptions.length > 0 && <VariantPicker options={variantOptions} currentColor={product.color ?? ""} currentStorage={product.storage ?? ""} currentModel={product.model ?? ""} colourHeading={phonePhotos.length > 0 ? "Choose Case Colour" : undefined} />}
          {phonePhotos.length > 0 && <PhoneColourPicker model={product.model ?? "iPhone"} photos={phonePhotos} images={product.images} />}
          {product.description && <p className="detail-description">{product.description}</p>}
          <div className="detail-buy"><AddToCart product={cartProduct} inStock={inStock} /></div>
          <div className="detail-promises">
            <p><StoreIcon name="truck" /> Home delivery within Butwal</p>
            <p><StoreIcon name="pin" /> <Link href="/locations" className="store-text-link">Pickup in Amarpath, Butwal</Link></p>
            <p><StoreIcon name="payment" /> Cash on delivery or QR payment</p>
            <p>
              <StoreIcon name="headset" />
              {whatsappHref
                ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="store-text-link">Ask about this product on WhatsApp</a>
                : <Link href="/contact" className="store-text-link">Contact iMart</Link>}
            </p>
          </div>
        </div>
      </div></GalleryProvider>
      {specs.size > 0 && (
        <section className="detail-section" aria-labelledby="product-specifications">
          <h2 id="product-specifications">Specifications</h2>
          <dl className="detail-spec-list">
            {Array.from(specs, ([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>
      )}
      {reviews.length > 0 && (
        <section className="detail-section" aria-labelledby="product-reviews">
          <h2 id="product-reviews">Customer reviews</h2>
          <ul className="detail-review-list">
            {reviews.map(review => {
              const rating = review.metadata.rating;
              return (
                <li key={review.id}>
                  <h3>{review.title}</h3>
                  {typeof rating === "number" && Number.isInteger(rating) && rating >= 1 && rating <= 5 && (
                    <p className="tabular-nums">{rating} out of 5 stars</p>
                  )}
                  {(review.body || review.summary) && <p>{review.body || review.summary}</p>}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {related.length > 0 && (
        <section className="detail-section detail-related" aria-labelledby="related-products">
          <h2 id="related-products">Related products</h2>
          <div className="catalog-products">{related.map(item => <ProductCard key={item.id} product={item} />)}</div>
        </section>
      )}
    </main>
  );
}
