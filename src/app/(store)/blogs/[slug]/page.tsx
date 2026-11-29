import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ContentBody, ContentPage } from "@/components/storefront/content-page";
import { getStoreContentBySlug } from "@/lib/storefront/content";
import { buyingGuides } from "@/lib/storefront/guides";
import { searchHref } from "@/lib/storefront/navigation";

export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

type GuidePageProps = { params: Promise<{ slug: string }> };

const getGuide = cache(async (slug: string) =>
  (await getStoreContentBySlug("article", slug)) ?? buyingGuides.find(guide => guide.slug === slug),
);

export async function generateMetadata({ params }: GuidePageProps) {
  const guide = await getGuide((await params).slug);
  return { title: guide?.title ?? "Buying guide", description: guide?.summary };
}

export default async function GuidePage({ params }: GuidePageProps) {
  const guide = await getGuide((await params).slug);
  if (!guide) notFound();

  const author = "metadata" in guide ? guide.metadata.author : null;

  return (
    <ContentPage title={guide.title} description={guide.summary}>
      <article className="content-prose">
        {typeof author === "string" && <p>By {author}</p>}
        {"image_url" in guide && guide.image_url && (
          <Image src={guide.image_url} alt="" width={800} height={450} unoptimized />
        )}
        <ContentBody body={guide.body} />
        {"search" in guide && <p><Link className="store-text-link" href={searchHref(guide.search)}>Browse related products</Link></p>}
        <Link className="store-text-link" href="/blogs">All buying guides</Link>
      </article>
    </ContentPage>
  );
}
