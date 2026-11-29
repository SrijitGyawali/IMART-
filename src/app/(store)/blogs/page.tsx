import Image from "next/image";
import Link from "next/link";
import { ContentPage } from "@/components/storefront/content-page";
import { getStoreContent } from "@/lib/storefront/content";
import { buyingGuides } from "@/lib/storefront/guides";

export const revalidate = 60;

export const metadata = { title: "Buying guides" };

export default async function GuidesPage() {
  const articles = await getStoreContent("article");
  const guides = articles.length ? articles : buyingGuides;

  return (
    <ContentPage title="Buying guides" description="Practical advice for choosing, using and buying your next device.">
      <div className="guide-grid">
        {guides.map(guide => (
          <article className="directory-card" key={guide.slug}>
            {"image_url" in guide && guide.image_url && (
              <Image src={guide.image_url} alt="" width={420} height={240} unoptimized />
            )}
            <h2><Link href={`/blogs/${guide.slug}`}>{guide.title}</Link></h2>
            {guide.summary && <p>{guide.summary}</p>}
          </article>
        ))}
      </div>
    </ContentPage>
  );
}
