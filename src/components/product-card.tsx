import Image from "next/image";
import Link from "next/link";
import { formatVariant } from "@/lib/format";
import type { PublicProduct } from "@/lib/types";
import { StoreIcon } from "./store-icon";

const priceFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

function getComparisonPrice({ price, compare_at_price }: PublicProduct) {
  return typeof compare_at_price === "number" && Number.isFinite(compare_at_price) && compare_at_price > price
    ? compare_at_price
    : undefined;
}

export function ProductPrices({ product }: { product: PublicProduct }) {
  const comparison = getComparisonPrice(product);
  return (
    <div className="product-prices tabular-nums">
      <strong><span className="sr-only">{comparison === undefined ? "Price " : "Sale price "}</span>Rs. {priceFormatter.format(product.price)}</strong>
      {comparison !== undefined && <del><span className="sr-only">Previous price </span>Rs. {priceFormatter.format(comparison)}</del>}
    </div>
  );
}

export function ProductCard({ product }: { product: PublicProduct }) {
  const variant = formatVariant(product.color, product.storage);
  return (
    <Link href={"/products/" + product.slug} className="shop-product" data-cursor="view">
      <div className="shop-product-image">
        {product.images[0] ? <Image src={product.images[0]} alt={product.name} fill sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 250px" className="object-contain" /> : <span className="product-placeholder"><StoreIcon name="bag" width={44} height={44} /></span>}
        {getComparisonPrice(product) !== undefined && <span className="product-badge">Sale</span>}
      </div>
      <div className="shop-product-content">
        <p className={"product-availability " + (product.stock <= 0 ? "unavailable" : "")}>{product.stock > 0 ? "In stock" : "Out of stock"}</p>
        <h3>{product.name}</h3>
        {variant && <p className="product-variant">{variant}</p>}
        <div className="product-card-bottom"><ProductPrices product={product} /><span aria-hidden="true"><StoreIcon name="arrow" width={17} /></span></div>
      </div>
    </Link>
  );
}
