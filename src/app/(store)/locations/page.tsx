import Image from "next/image";
import Link from "next/link";
import { ContentBody, ContentPage } from "@/components/storefront/content-page";
import { getStoreContent } from "@/lib/storefront/content";

export const revalidate = 60;

export const metadata = { title: "Store locations" };

export default async function LocationsPage() {
  const locations = await getStoreContent("location");

  return (
    <ContentPage title="Visit iMart" description="Find directions and details for your visit or store pickup.">
      <div className="contact-layout">
        {locations.length ? locations.map(location => {
          const { address, hours, phone } = location.metadata;
          const phoneHref = typeof phone === "string" ? phone.replace(/[^\d+]/g, "") : "";
          return (
            <article className="contact-panel content-prose" key={location.id}>
              {location.image_url && <Image src={location.image_url} alt="" width={540} height={300} unoptimized />}
              <h2>{location.title}</h2>
              {typeof address === "string" && <p>{address}</p>}
              {location.summary && <p>{location.summary}</p>}
              <ContentBody body={location.body} />
              {typeof hours === "string" ? <p>Hours · {hours}</p> : <p>Contact iMart to confirm opening hours.</p>}
              {typeof phone === "string" && <p>{phoneHref ? <a href={`tel:${phoneHref}`}>{phone}</a> : phone}</p>}
              {location.link_url && <p><a className="store-text-link" href={location.link_url}>Directions and store details</a></p>}
            </article>
          );
        }) : (
          <article className="contact-panel content-prose">
            <h2>iMart Butwal</h2>
            <p>Amarpath, Butwal, Rupandehi, Nepal</p>
            <p>Contact iMart to confirm opening hours and pickup timing.</p>
            <a className="store-text-link" href="https://maps.google.com/?q=Amarpath,Butwal">Find Amarpath on Google Maps</a>
          </article>
        )}
        <aside className="contact-panel content-prose">
          <h2>Planning a pickup?</h2>
          <p>Choose store pickup at checkout. Check with iMart before travelling to confirm when your order will be ready.</p>
          <Link className="store-text-link" href="/contact">Contact the store</Link>
        </aside>
      </div>
    </ContentPage>
  );
}
