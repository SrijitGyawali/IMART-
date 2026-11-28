import { CartProvider } from "@/components/cart-provider";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import "./store.css";
import "./catalogue.css";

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
        <div id="store-content" className="store-content">{children}</div>
        <Footer />
      </div>
    </CartProvider>
  );
}
