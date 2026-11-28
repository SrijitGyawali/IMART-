export const departments = [
  { name: "Apple", items: [["iPhone", "iPhone"], ["MacBook", "MacBook"], ["iPad", "iPad"], ["Apple Watch", "Apple Watch"], ["AirPods", "AirPods"]] },
  { name: "Accessories", items: [["Chargers", "charger"], ["Cables", "cable"], ["Cases", "case"], ["Adapters", "adapter"], ["Apple Pencil", "Apple Pencil"], ["Magic Keyboard", "Magic Keyboard"]] },
] as const;
export function whatsappUrl(raw: string | undefined, message?: string) {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const number = digits.startsWith("977") ? digits : "977" + digits;
  return "https://wa.me/" + number + (message ? "?text=" + encodeURIComponent(message) : "");
}
export const searchHref = (term: string) => "/products?q=" + encodeURIComponent(term);
