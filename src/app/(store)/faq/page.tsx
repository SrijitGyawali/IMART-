import Link from "next/link";
import { ContentBody, ContentPage } from "@/components/storefront/content-page";
import { getStoreContent } from "@/lib/storefront/content";

export const revalidate = 60;

export const metadata = { title: "Frequently asked questions" };

const storeQuestions = [
  { title: "How do I pay for an order?", body: "Checkout offers cash or QR payment. For QR orders, follow the instructions on the order confirmation page to share your payment screenshot via WhatsApp." },
  { title: "Can I pick up my order?", body: "Select store pickup when you check out. The pickup location is iMart in Amarpath, Butwal. Check with the store to confirm when your order will be ready." },
  { title: "What should I enter for delivery?", body: "Select delivery at checkout and enter the address where you want to receive the order. Ask iMart about delivery availability and timing for that address." },
  { title: "How do I get help with a product or order?", body: "Contact iMart with the exact product model or your order number. Ask the store about warranty terms or return options for your purchase." },
];

export default async function FaqPage() {
  const published = await getStoreContent("faq");
  const questions = published.length
    ? published.map(question => ({ id: question.slug, title: question.title, body: question.body || question.summary || "" }))
    : storeQuestions.map(question => ({ id: question.title, ...question }));

  return (
    <ContentPage title="Frequently asked questions" description="Find answers about ordering, payment and pickup at iMart.">
      <div className="faq-list">
        {questions.map(question => (
          <details key={question.id}>
            <summary>{question.title}</summary>
            <div className="content-prose">
              <ContentBody body={question.body} />
            </div>
          </details>
        ))}
      </div>
      <p className="content-prose">Need help with something else? <Link className="store-text-link" href="/contact">Contact iMart</Link>.</p>
    </ContentPage>
  );
}
