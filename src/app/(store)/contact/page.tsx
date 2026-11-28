import Link from "next/link";
import { ContentPage } from "@/components/storefront/content-page";
import { ContactTopics } from "@/components/storefront/contact-topics";
import { whatsappUrl } from "@/lib/storefront/navigation";

export const metadata = { title: "Contact iMart" };

export default async function ContactPage({ searchParams }: {
  searchParams: Promise<{ topic?: string | string[] }>;
}) {
  const { topic } = await searchParams;
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  return (
    <ContentPage title="Contact iMart" description="Ask about a product, an order or your visit to the store.">
      <div className="contact-layout">
        {number && whatsappUrl(number) && (
          <section className="contact-panel content-prose">
            <h2>Chat with the store</h2>
            <ContactTopics number={number} initialTopic={typeof topic === "string" ? topic : undefined} />
            <p>You can edit your message in WhatsApp before sending it.</p>
          </section>
        )}
        <section className="contact-panel content-prose">
          <h2>Visit us in Butwal</h2>
          <p>Amarpath, Butwal, Rupandehi, Nepal</p>
          <p>For help with an order, have your order number handy. For product support, share the model and variant.</p>
          <p><Link className="store-text-link" href="/locations">Find the store</Link> · <Link className="store-text-link" href="/faq">Read the FAQ</Link></p>
        </section>
      </div>
    </ContentPage>
  );
}
