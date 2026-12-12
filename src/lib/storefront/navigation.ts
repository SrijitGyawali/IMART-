export const departments = [
  { name: "Apple", items: [["iPhone", "/products?category=iphone"], ["MacBook", "/products?category=macbook"], ["iPad", "/products?category=ipad"], ["Apple Watch", "/products?category=apple-watch"], ["AirPods", "/products?category=airpods"], ["iMac & Mac mini", "/products?category=mac-desktop"]] },
  { name: "Accessories", items: [["Chargers", "/products?category=chargers"], ["Cables", "cable"], ["Cases", "/products?category=cases"], ["Adapters", "adapter"], ["Apple Pencil", "Apple Pencil"], ["Magic Keyboard", "Magic Keyboard"]] },
] as const;
export const megaMenus = {
  Apple: {
    title: "Explore Apple",
    primary: [["iPhone", "/products?category=iphone"], ["MacBook", "/products?category=macbook"], ["iPad", "/products?category=ipad"], ["Apple Watch", "/products?category=apple-watch"], ["AirPods", "/products?category=airpods"], ["iMac & Mac mini", "/products?category=mac-desktop"]],
    columns: [
      { title: "Shop", links: [["New arrivals", "/products"], ["On sale", "/sale"], ["Shop by brand", "/brands"], ["Every category", "/categories"]] },
      { title: "More from iMart", links: [["Book a repair", "/#book-repair"], ["Buying guides", "/blogs"], ["EMI calculator", "/emi-calculator"], ["Visit our store", "/locations"]] },
    ],
  },
  Accessories: {
    title: "Explore Accessories",
    primary: [["Chargers", "/products?category=chargers"], ["Cables", "cable"], ["Cases", "/products?category=cases"], ["Adapters", "adapter"], ["Apple Pencil", "Apple Pencil"], ["Magic Keyboard", "Magic Keyboard"]],
    columns: [
      { title: "Shop", links: [["Every category", "/categories"], ["On sale", "/sale"], ["Shop by brand", "/brands"]] },
      { title: "Need help?", links: [["Talk to iMart", "/contact"], ["Buying guides", "/blogs"], ["Visit our store", "/locations"]] },
    ],
  },
} as const;
export type MegaMenuName = keyof typeof megaMenus;

export function whatsappUrl(raw: string | undefined, message?: string) {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const number = digits.startsWith("977") ? digits : "977" + digits;
  return "https://wa.me/" + number + (message ? "?text=" + encodeURIComponent(message) : "");
}
export const searchHref = (term: string) => term.startsWith("/") ? term : "/products?q=" + encodeURIComponent(term);
