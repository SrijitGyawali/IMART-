import { IPHONE_CATALOG } from "./iphone-catalog";
import { iphoneSeries } from "./iphone-models";

export interface AppleModel { name: string; line: string; colours: string[]; options: string[] }
export interface AppleFamily { id: string; label: string; categorySlug: string; optionTitle: string; optionExample: string; models: AppleModel[] }

const m = (line: string, name: string, colours: string[], options: string[] = []): AppleModel => ({ name, line, colours, options });
const each = (names: string[], build: (name: string) => AppleModel) => names.map(build);
const wifiAndCellular = (storage: string[]) => [...storage.map(s => `${s} / Wi-Fi`), ...storage.map(s => `${s} / Wi-Fi + Cellular`)];
const gpsAndCellular = (sizes: string[]) => sizes.flatMap(s => [`${s} / GPS`, `${s} / GPS + Cellular`]);
const cellularOnly = (sizes: string[]) => sizes.map(s => `${s} / GPS + Cellular`);

const blackSilver = ["Space Black", "Silver"];
const graySilver = ["Space Gray", "Silver"];
const airNew = ["Sky Blue", "Silver", "Starlight", "Midnight"];
const airOld = ["Midnight", "Starlight", "Space Gray", "Silver"];

const m5Max = ["32-core GPU / 36GB / 2TB", "40-core GPU / 48GB / 2TB", "40-core GPU / 64GB / 2TB", "40-core GPU / 128GB / 4TB"];
const m5Pro14 = ["16-core GPU / 24GB / 1TB", "20-core GPU / 24GB / 1TB", "20-core GPU / 48GB / 1TB", "20-core GPU / 48GB / 2TB", "20-core GPU / 64GB / 2TB"];
const m5Pro16 = ["24GB / 1TB", "48GB / 1TB", "48GB / 2TB", "64GB / 2TB"];
const m4Max = ["32-core GPU / 36GB / 1TB", "40-core GPU / 48GB / 1TB"];

const MACBOOKS: AppleModel[] = [
  m("MacBook Neo", "MacBook Neo 13-inch", ["Silver", "Blush", "Citrus", "Indigo"], ["8GB / 256GB", "8GB / 512GB"]),
  ...each(["MacBook Air 13-inch (M5)", "MacBook Air 15-inch (M5)"], n => m("MacBook Air", n, airNew, ["16GB / 512GB", "16GB / 1TB", "24GB / 1TB"])),
  ...each(["MacBook Air 13-inch (M4)", "MacBook Air 15-inch (M4)"], n => m("MacBook Air", n, airNew, ["16GB / 256GB", "16GB / 512GB", "24GB / 512GB"])),
  ...each(["MacBook Air 13-inch (M3)", "MacBook Air 15-inch (M3)"], n => m("MacBook Air", n, airOld, ["8GB / 256GB", "8GB / 512GB", "16GB / 256GB", "16GB / 512GB", "24GB / 512GB"])),
  ...each(["MacBook Air 13-inch (M2)", "MacBook Air 15-inch (M2)"], n => m("MacBook Air", n, airOld, ["8GB / 256GB", "8GB / 512GB", "16GB / 256GB", "16GB / 512GB"])),
  m("MacBook Air", "MacBook Air 13-inch (M1)", ["Space Gray", "Gold", "Silver"], ["8GB / 256GB", "8GB / 512GB", "16GB / 256GB", "16GB / 512GB"]),
  m("MacBook Pro", "MacBook Pro 14-inch PROLED XDR (M5 Pro)", blackSilver, m5Pro14),
  m("MacBook Pro", "MacBook Pro 14-inch PROLED XDR (M5 Max)", blackSilver, m5Max),
  m("MacBook Pro", "MacBook Pro 16-inch PROLED XDR (M5 Pro)", blackSilver, m5Pro16),
  m("MacBook Pro", "MacBook Pro 16-inch PROLED XDR (M5 Max)", blackSilver, m5Max),
  m("MacBook Pro", "MacBook Pro 14-inch (M6)", blackSilver, ["16GB / 1TB", "24GB / 1TB", "32GB / 1TB", "32GB / 2TB"]),
  m("MacBook Pro", "MacBook Pro 14-inch (M5 Pro)", blackSilver, m5Pro14),
  m("MacBook Pro", "MacBook Pro 14-inch (M5 Max)", blackSilver, m5Max),
  m("MacBook Pro", "MacBook Pro 16-inch (M5 Pro)", blackSilver, m5Pro16),
  m("MacBook Pro", "MacBook Pro 16-inch (M5 Max)", blackSilver, m5Max),
  m("MacBook Pro", "MacBook Pro 14-inch (M5)", blackSilver, ["16GB / 512GB", "16GB / 1TB", "24GB / 1TB", "32GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 14-inch (M4)", blackSilver, ["16GB / 512GB", "16GB / 1TB", "24GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 14-inch (M4 Pro)", blackSilver, ["16-core GPU / 24GB / 512GB", "20-core GPU / 24GB / 1TB", "20-core GPU / 48GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 14-inch (M4 Max)", blackSilver, m4Max),
  m("MacBook Pro", "MacBook Pro 16-inch (M4 Pro)", blackSilver, ["24GB / 512GB", "48GB / 512GB", "48GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 16-inch (M4 Max)", blackSilver, m4Max),
  m("MacBook Pro", "MacBook Pro 14-inch (M3)", graySilver, ["8GB / 512GB", "8GB / 1TB", "16GB / 512GB", "16GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 14-inch (M3 Pro)", blackSilver, ["18GB / 512GB", "18GB / 1TB", "36GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 14-inch (M3 Max)", blackSilver, ["36GB / 1TB", "48GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 16-inch (M3 Pro)", blackSilver, ["18GB / 512GB", "36GB / 512GB"]),
  m("MacBook Pro", "MacBook Pro 16-inch (M3 Max)", blackSilver, ["36GB / 1TB", "48GB / 1TB"]),
  m("MacBook Pro", "MacBook Pro 13-inch (M2)", graySilver, ["8GB / 256GB", "8GB / 512GB", "16GB / 512GB"]),
  ...each(["MacBook Pro 14-inch (M2 Pro)", "MacBook Pro 16-inch (M2 Pro)"], n => m("MacBook Pro", n, graySilver, ["16GB / 512GB", "16GB / 1TB", "32GB / 1TB"])),
  ...each(["MacBook Pro 14-inch (M2 Max)", "MacBook Pro 16-inch (M2 Max)"], n => m("MacBook Pro", n, graySilver, ["32GB / 1TB", "64GB / 1TB"])),
  m("MacBook Pro", "MacBook Pro 13-inch (M1)", graySilver, ["8GB / 256GB", "8GB / 512GB", "16GB / 256GB", "16GB / 512GB"]),
  ...each(["MacBook Pro 14-inch (M1 Pro)", "MacBook Pro 16-inch (M1 Pro)"], n => m("MacBook Pro", n, graySilver, ["16GB / 512GB", "16GB / 1TB", "32GB / 1TB"])),
  ...each(["MacBook Pro 14-inch (M1 Max)", "MacBook Pro 16-inch (M1 Max)"], n => m("MacBook Pro", n, graySilver, ["32GB / 1TB", "64GB / 1TB"])),
];

const imacColours = ["Blue", "Green", "Pink", "Silver", "Yellow", "Orange", "Purple"];
const MAC_DESKTOPS: AppleModel[] = [
  m("iMac", "iMac 24-inch (M6)", imacColours, ["10-core GPU / 16GB / 256GB", "12-core GPU / 16GB / 256GB", "12-core GPU / 16GB / 512GB", "12-core GPU / 24GB / 512GB"]),
  m("iMac", "iMac 24-inch (M4)", imacColours, ["8-core GPU / 16GB / 256GB", "10-core GPU / 16GB / 256GB", "10-core GPU / 16GB / 512GB", "10-core GPU / 24GB / 512GB"]),
  m("iMac", "iMac 24-inch (M3)", imacColours, ["8-core GPU / 8GB / 256GB", "10-core GPU / 8GB / 256GB", "10-core GPU / 8GB / 512GB"]),
  m("iMac", "iMac 24-inch (M1)", imacColours, ["7-core GPU / 8GB / 256GB", "8-core GPU / 8GB / 256GB", "8-core GPU / 8GB / 512GB"]),
  m("Mac mini", "Mac mini (M6)", ["Silver"], ["16GB / 256GB", "16GB / 512GB", "24GB / 512GB"]),
  m("Mac mini", "Mac mini (M5 Pro)", ["Silver"], ["24GB / 512GB", "48GB / 1TB"]),
  m("Mac mini", "Mac mini (M4)", ["Silver"], ["16GB / 256GB", "16GB / 512GB", "24GB / 512GB"]),
  m("Mac mini", "Mac mini (M4 Pro)", ["Silver"], ["24GB / 512GB", "48GB / 1TB"]),
  m("Mac mini", "Mac mini (M2)", ["Silver"], ["8GB / 256GB", "8GB / 512GB", "16GB / 256GB"]),
  m("Mac mini", "Mac mini (M2 Pro)", ["Silver"], ["16GB / 512GB"]),
  m("Mac Studio", "Mac Studio (M5 Max)", ["Silver"], ["36GB / 512GB", "48GB / 1TB", "64GB / 1TB"]),
  m("Mac Studio", "Mac Studio (M5 Ultra)", ["Silver"], ["96GB / 1TB", "256GB / 2TB"]),
  m("Mac Studio", "Mac Studio (M4 Max)", ["Silver"], ["36GB / 512GB", "48GB / 1TB", "64GB / 1TB"]),
  m("Mac Studio", "Mac Studio (M3 Ultra)", ["Silver"], ["96GB / 1TB"]),
];

const proStorage = wifiAndCellular(["256GB", "512GB", "1TB", "2TB"]);
const oldProStorage = wifiAndCellular(["128GB", "256GB", "512GB", "1TB", "2TB"]);
const airStorage = wifiAndCellular(["128GB", "256GB", "512GB", "1TB"]);
const ipadStorage = wifiAndCellular(["128GB", "256GB", "512GB"]);
const smallStorage = wifiAndCellular(["64GB", "256GB"]);
const IPADS: AppleModel[] = [
  ...each(["iPad Pro 13-inch (M5)", "iPad Pro 11-inch (M5)", "iPad Pro 13-inch (M4)", "iPad Pro 11-inch (M4)"], n => m("iPad Pro", n, blackSilver, proStorage)),
  ...each(["iPad Pro 12.9-inch (M2)", "iPad Pro 11-inch (M2)", "iPad Pro 12.9-inch (M1)", "iPad Pro 11-inch (M1)"], n => m("iPad Pro", n, graySilver, oldProStorage)),
  ...each(["iPad Air 13-inch (M4)", "iPad Air 11-inch (M4)", "iPad Air 13-inch (M3)", "iPad Air 11-inch (M3)", "iPad Air 13-inch (M2)", "iPad Air 11-inch (M2)"],
    n => m("iPad Air", n, ["Blue", "Purple", "Starlight", "Space Gray"], airStorage)),
  m("iPad Air", "iPad Air (5th generation)", ["Space Gray", "Starlight", "Pink", "Purple", "Blue"], smallStorage),
  m("iPad Air", "iPad Air (4th generation)", ["Space Gray", "Silver", "Rose Gold", "Green", "Sky Blue"], smallStorage),
  m("iPad mini", "iPad mini (A20 Pro)", ["Midnight", "Starlight"], ipadStorage),
  m("iPad mini", "iPad mini (A17 Pro)", ["Space Gray", "Blue", "Purple", "Starlight"], ipadStorage),
  m("iPad mini", "iPad mini (6th generation)", ["Space Gray", "Pink", "Purple", "Starlight"], smallStorage),
  m("iPad", "iPad 11-inch (A16)", ["Silver", "Blue", "Pink", "Yellow"], ipadStorage),
  m("iPad", "iPad (10th generation)", ["Silver", "Blue", "Pink", "Yellow"], smallStorage),
  m("iPad", "iPad (9th generation)", ["Space Gray", "Silver"], smallStorage),
  m("iPad", "iPad (8th generation)", ["Space Gray", "Silver", "Gold"], wifiAndCellular(["32GB", "128GB"])),
];

const steel = ["Graphite", "Silver", "Gold"];
const WATCHES: AppleModel[] = [
  m("Series", "Apple Watch Series 12 (Aluminum)", ["Space Gray", "Black", "Light Gold", "Dark Bronze"], gpsAndCellular(["42mm", "46mm"])),
  m("Series", "Apple Watch Series 12 (Titanium)", ["Natural", "Radiant Gold"], cellularOnly(["42mm", "46mm"])),
  m("Series", "Apple Watch Series 12 (Ceramic)", ["Pearl White", "Night Blue"], cellularOnly(["42mm", "46mm"])),
  m("Series", "Apple Watch Series 11 (Aluminum)", ["Jet Black", "Space Gray", "Silver", "Rose Gold"], gpsAndCellular(["42mm", "46mm"])),
  m("Series", "Apple Watch Series 11 (Titanium)", ["Natural", "Gold", "Slate"], cellularOnly(["42mm", "46mm"])),
  m("Series", "Apple Watch Series 10 (Aluminum)", ["Jet Black", "Silver", "Rose Gold"], gpsAndCellular(["42mm", "46mm"])),
  m("Series", "Apple Watch Series 10 (Titanium)", ["Natural", "Gold", "Slate"], cellularOnly(["42mm", "46mm"])),
  m("Series", "Apple Watch Series 9 (Aluminum)", ["Midnight", "Starlight", "Silver", "Pink", "(PRODUCT)RED"], gpsAndCellular(["41mm", "45mm"])),
  m("Series", "Apple Watch Series 9 (Stainless Steel)", steel, cellularOnly(["41mm", "45mm"])),
  m("Series", "Apple Watch Series 8 (Aluminum)", ["Midnight", "Starlight", "Silver", "(PRODUCT)RED"], gpsAndCellular(["41mm", "45mm"])),
  m("Series", "Apple Watch Series 8 (Stainless Steel)", steel, cellularOnly(["41mm", "45mm"])),
  m("Series", "Apple Watch Series 7 (Aluminum)", ["Midnight", "Starlight", "Green", "Blue", "(PRODUCT)RED"], gpsAndCellular(["41mm", "45mm"])),
  m("Series", "Apple Watch Series 7 (Stainless Steel)", steel, cellularOnly(["41mm", "45mm"])),
  ...each(["Apple Watch Ultra 4", "Apple Watch Ultra 3", "Apple Watch Ultra 2"], n => m("Ultra", n, ["Natural", "Black"], ["49mm / GPS + Cellular"])),
  m("Ultra", "Apple Watch Ultra (1st generation)", ["Natural"], ["49mm / GPS + Cellular"]),
  m("SE", "Apple Watch SE 3", ["Midnight", "Starlight"], gpsAndCellular(["40mm", "44mm"])),
  m("SE", "Apple Watch SE (2nd generation)", ["Midnight", "Starlight", "Silver"], gpsAndCellular(["40mm", "44mm"])),
  m("SE", "Apple Watch SE (1st generation)", ["Space Gray", "Silver", "Gold"], gpsAndCellular(["40mm", "44mm"])),
];

const AIRPODS: AppleModel[] = [
  ...each(["AirPods 5", "AirPods 5 with Wireless Charging Case", "AirPods 4", "AirPods 4 with Active Noise Cancellation", "AirPods (3rd generation)", "AirPods (2nd generation)"], n => m("AirPods", n, ["White"])),
  ...each(["AirPods Pro 3", "AirPods Pro 2 (USB-C)", "AirPods Pro 2 (Lightning)"], n => m("AirPods Pro", n, ["White"])),
  ...each(["AirPods Max 2", "AirPods Max (USB-C)"], n => m("AirPods Max", n, ["Midnight", "Starlight", "Blue", "Purple", "Orange"])),
  m("AirPods Max", "AirPods Max (Lightning)", ["Space Gray", "Silver", "Sky Blue", "Green", "Pink"]),
];

const IPHONES: AppleModel[] = Object.entries(IPHONE_CATALOG).map(([name, spec]) => m(iphoneSeries(name), name, spec.colours, spec.storage)).reverse();

export const APPLE_FAMILIES: AppleFamily[] = [
  { id: "iphone", label: "iPhone", categorySlug: "iphone", optionTitle: "Storage", optionExample: "256GB", models: IPHONES },
  { id: "macbook", label: "MacBook", categorySlug: "macbook", optionTitle: "Memory / storage", optionExample: "32GB / 1TB", models: MACBOOKS },
  { id: "ipad", label: "iPad", categorySlug: "ipad", optionTitle: "Storage / connection", optionExample: "256GB / Wi-Fi", models: IPADS },
  { id: "watch", label: "Apple Watch", categorySlug: "apple-watch", optionTitle: "Case size / connection", optionExample: "46mm / GPS", models: WATCHES },
  { id: "airpods", label: "AirPods", categorySlug: "airpods", optionTitle: "Option", optionExample: "", models: AIRPODS },
  { id: "mac", label: "iMac, Mac mini & Studio", categorySlug: "mac-desktop", optionTitle: "Memory / storage", optionExample: "24GB / 1TB", models: MAC_DESKTOPS },
];

const byName = new Map(APPLE_FAMILIES.flatMap(family => family.models.map(model => [model.name.toLowerCase(), { family, model }] as const)));

export function findAppleModel(name: string | null | undefined) {
  const key = (name ?? "").trim().toLowerCase();
  return byName.get(key) ?? byName.get(key.replace(/^apple\s+/, "")) ?? (key ? byName.get(`iphone ${key}`) : undefined);
}

export const modelsByLine = (family: AppleFamily) => family.models.reduce<{ line: string; models: AppleModel[] }[]>((groups, model) => {
  const group = groups.find(g => g.line === model.line);
  if (group) group.models.push(model);
  else groups.push({ line: model.line, models: [model] });
  return groups;
}, []);

export const appleProductName = (model: string) => (/^apple\b/i.test(model) ? model : `Apple ${model}`);
