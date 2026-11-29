export const departments = [
  { name: "Apple", items: [["iPhone", "iPhone"], ["MacBook", "MacBook"], ["iPad", "iPad"], ["Apple Watch", "Apple Watch"], ["AirPods", "AirPods"]] },
  { name: "Accessories", items: [["Chargers", "charger"], ["Cables", "cable"], ["Cases", "case"], ["Adapters", "adapter"], ["Apple Pencil", "Apple Pencil"], ["Magic Keyboard", "Magic Keyboard"]] },
] as const;
export const megaMenus = {
  Apple: {
    title: "Explore Apple",
    primary: [["iPhone", "iPhone"], ["MacBook", "MacBook"], ["iPad", "iPad"], ["Apple Watch", "Apple Watch"], ["AirPods", "AirPods"]],
    columns: [
      { title: "Shop", links: [["New arrivals", "/products"], ["On sale", "/sale"], ["Shop by brand", "/brands"], ["Every category", "/categories"]] },
      { title: "More from iMart", links: [["Book a repair", "/#book-repair"], ["Buying guides", "/blogs"], ["EMI calculator", "/emi-calculator"], ["Visit our store", "/locations"]] },
    ],
  },
  Accessories: {
    title: "Explore Accessories",
    primary: [["Chargers", "charger"], ["Cables", "cable"], ["Cases", "case"], ["Adapters", "adapter"], ["Apple Pencil", "Apple Pencil"], ["Magic Keyboard", "Magic Keyboard"]],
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
export const searchHref = (term: string) => "/products?q=" + encodeURIComponent(term);
