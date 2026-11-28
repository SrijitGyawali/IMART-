export const departments = [
  { name: "Apple", items: [["iPhone", "iPhone"], ["MacBook", "MacBook"], ["iPad", "iPad"], ["Apple Watch", "Apple Watch"], ["AirPods", "AirPods"]] },
  { name: "Android", items: [["Samsung", "Samsung"], ["Nothing", "Nothing"], ["OnePlus", "OnePlus"], ["Xiaomi", "Xiaomi"]] },
  { name: "Photo & video", items: [["Cameras", "camera"], ["Drones", "drone"], ["Microphones", "microphone"], ["Memory cards", "memory card"]] },
  { name: "Audio", items: [["Speakers", "speaker"], ["Headphones", "headphone"], ["Earbuds", "earbud"], ["Soundbars", "soundbar"]] },
  { name: "Accessories", items: [["Chargers", "charger"], ["Cables", "cable"], ["Cases", "case"], ["Power banks", "power bank"], ["Hubs & adapters", "adapter"]] },
] as const;
export function whatsappUrl(raw: string | undefined, message?: string) {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const number = digits.startsWith("977") ? digits : "977" + digits;
  return "https://wa.me/" + number + (message ? "?text=" + encodeURIComponent(message) : "");
}
export const searchHref = (term: string) => "/products?q=" + encodeURIComponent(term);
