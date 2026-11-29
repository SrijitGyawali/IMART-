import { CartProvider } from "@/components/cart-provider";
import { Navbar } from "@/components/navbar";
import { ViewTransition } from "react";
import { Footer } from "@/components/footer";
import { ScrollReveal } from "@/components/storefront/scroll-reveal";
import "./store.css";
import "./catalogue.css";
import "./motion.css";

export default function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <CartProvider>
      <div className="storefront">
        <a href="#store-content" className="store-skip">Skip to content</a>
        <Navbar />
        <ViewTransition default="page">
          <div id="store-content" className="store-content">{children}</div>
        </ViewTransition>
        <ScrollReveal />
        <Footer />
      </div>
    </CartProvider>
  );
}
