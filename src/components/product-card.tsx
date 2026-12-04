import Image from "next/image";
import Link from "next/link";
import { formatVariant } from "@/lib/format";
import { colourSwatch, storageBytes } from "@/lib/iphone-catalog";
import type { PublicProduct } from "@/lib/types";
import { StoreIcon } from "./store-icon";

const priceFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

function getComparisonPrice({ price, compare_at_price }: PublicProduct) {
  return typeof compare_at_price === "number" && Number.isFinite(compare_at_price) && compare_at_price > price
    ? compare_at_price
    : undefined;
}

function stripSuffix(name: string, suffix: string | undefined) {
  const s = suffix?.trim();
  return s && name.toLowerCase().endsWith(" " + s.toLowerCase()) ? name.slice(0, -s.length - 1).trimEnd() : name;
}

export function groupDisplayName(product: PublicProduct) {
  if ((product.variant_count ?? 1) < 2) return product.name;
  const colours = (product.variant_colours?.length ?? 0) > 1;
  const storages = (product.variant_storages?.length ?? 0) > 1;
  let name = product.name;
  if (colours) name = stripSuffix(name, product.color);
  if (storages) name = stripSuffix(name, product.storage);
  return name || product.name;
}

export function ProductPrices({ product, from = false }: { product: PublicProduct; from?: boolean }) {
  const comparison = from ? undefined : getComparisonPrice(product);
  const price = from ? product.min_price ?? product.price : product.price;
  return (
    <div className="product-prices tabular-nums">
      <strong><span className="sr-only">{comparison === undefined ? "Price " : "Sale price "}</span>{from && <span className="product-from">From </span>}Rs. {priceFormatter.format(price)}</strong>
      {comparison !== undefined && <del><span className="sr-only">Previous price </span>Rs. {priceFormatter.format(comparison)}</del>}
    </div>
  );
}

export function ProductCard({ product }: { product: PublicProduct }) {
  const colours = product.variant_colours ?? [];
  const storages = [...(product.variant_storages ?? [])].sort((a, b) => storageBytes(a) - storageBytes(b));
  const grouped = (product.variant_count ?? 1) > 1 && (colours.length > 1 || storages.length > 1);
  const variedPrice = grouped && product.min_price !== undefined && product.max_price !== undefined && product.min_price < product.max_price;
  const name = grouped ? groupDisplayName(product) : product.name;
  const variant = grouped
    ? [colours.length > 1 ? `${colours.length} colours` : formatVariant(colours[0], null), storages.length > 1 ? `${storages[0]} – ${storages[storages.length - 1]}` : storages[0]].filter(Boolean).join(" · ")
    : formatVariant(product.color, product.storage);
  return (
    <Link href={"/products/" + product.slug} className="shop-product" data-cursor="view">
      <div className="shop-product-image">
        {product.images[0] ? <Image src={product.images[0]} alt={name} fill sizes="(max-width: 600px) 45vw, (max-width: 1000px) 30vw, 250px" className="object-contain" /> : <span className="product-placeholder"><StoreIcon name="bag" width={44} height={44} /></span>}
        {getComparisonPrice(product) !== undefined && <span className="product-badge">Sale</span>}
      </div>
      <div className="shop-product-content">
        <p className={"product-availability " + (product.stock <= 0 ? "unavailable" : "")}>{product.stock > 0 ? "In stock" : "Out of stock"}</p>
        <h3>{name}</h3>
        {grouped && colours.length > 1 && <span className="product-swatches" aria-hidden="true">
          {colours.slice(0, 6).map(c => <span key={c} title={c} style={{ background: colourSwatch(c) }} />)}
          {colours.length > 6 && <em>+{colours.length - 6}</em>}
        </span>}
        {variant && <p className="product-variant">{variant}</p>}
        <div className="product-card-bottom"><ProductPrices product={product} from={variedPrice} /><span aria-hidden="true"><StoreIcon name="arrow" width={17} /></span></div>
      </div>
    </Link>
  );
}
