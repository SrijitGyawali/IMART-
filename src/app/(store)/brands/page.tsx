import Link from "next/link";
import { ContentPage } from "@/components/storefront/content-page";
import { getBrands } from "@/lib/queries";
import type { Brand } from "@/lib/types";

export const metadata = { title: "Brands" };

export default async function BrandsPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const [{ q }, brands] = await Promise.all([searchParams, getBrands({ publishedOnly: true })]);
  const term = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const search = term.toLocaleLowerCase();
  const groups = new Map<string, Brand[]>();

  for (const brand of brands.sort((a, b) => a.name.localeCompare(b.name))) {
    if (!brand.name.toLocaleLowerCase().includes(search)) continue;
    const initial = brand.name.trim().charAt(0).toLocaleUpperCase();
    const letter = /\p{L}/u.test(initial) ? initial : "#";
    const group = groups.get(letter) ?? [];
    group.push(brand);
    groups.set(letter, group);
  }

  return (
    <ContentPage title="Shop by brand" description="Find a brand and explore its products at iMart.">
      <form className="directory-toolbar" action="/brands" role="search">
        <label htmlFor="brand-search">Search brands</label>
        <input type="search" name="q" id="brand-search" defaultValue={term} maxLength={80} />
        <button className="store-button" type="submit">Search</button>
        {term && <Link className="store-text-link" href="/brands">Clear search</Link>}
      </form>
      {groups.size ? Array.from(groups, ([letter, group]) => (
        <section className="directory-group" key={letter} aria-label={letter}>
          <h2>{letter}</h2>
          <ul className="directory-grid">
            {group.map(brand => (
              <li key={brand.id}>
                <Link className="directory-card" href={`/products?brand=${encodeURIComponent(brand.slug)}`}>{brand.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )) : <p>{term ? "No brands match your search." : "No brands are listed yet."}</p>}
    </ContentPage>
  );
}
