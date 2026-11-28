import Link from "next/link";
import { ContentPage } from "@/components/storefront/content-page";

export const metadata = { title: "About iMart" };

export default function AboutPage() {
  return (
    <ContentPage title="About iMart" description="A local tech store in Amarpath, Butwal.">
      <div className="content-prose">
        <p>Browse phones, laptops and accessories online, or visit the shop in Amarpath to talk through what fits your needs. Our catalogue shows prices and available variants so you can compare before ordering.</p>
        <h2>Shop online or visit in person</h2>
        <p>Choose delivery or store pickup at checkout. If you have a question about a device, accessory compatibility or an existing order, get in touch with the store.</p>
        <p><Link className="store-text-link" href="/products">Browse products</Link> · <Link className="store-text-link" href="/locations">Find the store</Link></p>
      </div>
    </ContentPage>
  );
}
