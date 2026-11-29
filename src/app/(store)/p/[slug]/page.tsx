import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ContentBody, ContentPage } from "@/components/storefront/content-page";
import { getStoreContentBySlug } from "@/lib/storefront/content";

export const revalidate = 60;

export async function generateStaticParams() {
  return [];
}

type InformationPageProps = { params: Promise<{ slug: string }> };

const defaultPages = new Map<string, { title: string; summary: string; body: string; image_url?: string }>([
  ["privacy", {
    title: "Privacy",
    summary: "Information used when you order from iMart.",
    body: "When you place an order, checkout asks for your name and phone number. If you choose delivery, it also asks for your delivery address. The order records the items and your payment and fulfilment choices so iMart can confirm and process your purchase.\n\nIf you choose QR payment, the order confirmation explains how to share your payment screenshot through WhatsApp. When you open WhatsApp, you can review your message and choose whether to send it.\n\nContact iMart if you have questions about the details you provided with an order.",
  }],
  ["shopping-information", {
    title: "Shopping information",
    summary: "What to expect when you order from iMart.",
    body: "Check the exact model, colour, storage and availability on the product page before you order.\n\nChoose delivery or pickup at checkout. For delivery, enter the address where you want to receive the order. For pickup, ask the store when your order will be ready at iMart in Amarpath, Butwal.\n\nChoose cash or QR payment at checkout. If you choose QR, follow the payment instructions after placing your order. Keep your order number in case you need help.\n\nFor questions about returns, product support or warranty terms, contact iMart with your order number and product details.",
  }],
]);

const getPage = cache(async (slug: string) =>
  (await getStoreContentBySlug("page", slug)) ?? defaultPages.get(slug),
);

export async function generateMetadata({ params }: InformationPageProps) {
  const page = await getPage((await params).slug);
  return { title: page?.title ?? "Store information", description: page?.summary };
}

export default async function InformationPage({ params }: InformationPageProps) {
  const page = await getPage((await params).slug);
  if (!page) notFound();

  return (
    <ContentPage title={page.title} description={page.summary}>
      <article className="content-prose">
        {page.image_url && (
          <Image src={page.image_url} alt="" width={800} height={450} unoptimized />
        )}
        <ContentBody body={page.body} />
        <Link className="store-text-link" href="/contact">Contact iMart</Link>
      </article>
    </ContentPage>
  );
}
