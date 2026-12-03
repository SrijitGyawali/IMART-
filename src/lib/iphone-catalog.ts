export const IPHONE_COLOURS: Record<string, string> = {
  "Space Gray": "#5b5b60", "Space Grey": "#5b5b60", Silver: "#e3e4e5", Gold: "#e9d3b4", "Rose Gold": "#e9c3bc",
  "Jet Black": "#0b0b0c", Black: "#1d1d1f", White: "#f5f5f0", "(PRODUCT)RED": "#bf0013",
  Blue: "#3b6fa5", Yellow: "#f3d36b", Coral: "#f07b62", Green: "#aed5c4", Purple: "#cfc3e0",
  "Midnight Green": "#4e5851", "Pacific Blue": "#2d4e5c", Graphite: "#54524f",
  Midnight: "#232a31", Starlight: "#f8f1e6", Pink: "#f6d6d1", "Sierra Blue": "#a7c1d9", "Alpine Green": "#576856",
  "Space Black": "#2e2c2e", "Deep Purple": "#594f63",
  "Black Titanium": "#3c3c3d", "White Titanium": "#f2f1ed", "Blue Titanium": "#3f4a58", "Natural Titanium": "#bab4a9",
  "Desert Titanium": "#bfa48f", Teal: "#b0d4d2", Ultramarine: "#9aadf6",
  Lavender: "#d8ccf0", "Mist Blue": "#9fb8d6", Sage: "#b5c2a5",
  "Cloud White": "#f6f6f3", "Light Gold": "#efe1c6", "Sky Blue": "#cde2f1",
  "Cosmic Orange": "#e5732f", "Deep Blue": "#2f3a56", "Soft Pink": "#f3d3d6",
  Glacier: "#c5d3dc", Burgundy: "#5a1e2b",
  "Star White": "#f4f2ec", "Night Sky": "#253248",
};

type Spec = { colours: string[]; storage: string[] };

const s = (colours: string[], storage: string[]): Spec => ({ colours, storage });
const titanium15 = ["Black Titanium", "White Titanium", "Blue Titanium", "Natural Titanium"];
const titanium16 = ["Black Titanium", "White Titanium", "Natural Titanium", "Desert Titanium"];

export const IPHONE_CATALOG: Record<string, Spec> = {
  "iPhone 6": s(["Space Gray", "Silver", "Gold"], ["16GB", "32GB", "64GB", "128GB"]),
  "iPhone 6 Plus": s(["Space Gray", "Silver", "Gold"], ["16GB", "32GB", "64GB", "128GB"]),
  "iPhone 6s": s(["Space Gray", "Silver", "Gold", "Rose Gold"], ["16GB", "32GB", "64GB", "128GB"]),
  "iPhone 6s Plus": s(["Space Gray", "Silver", "Gold", "Rose Gold"], ["16GB", "32GB", "64GB", "128GB"]),
  "iPhone SE (1st gen)": s(["Space Gray", "Silver", "Gold", "Rose Gold"], ["16GB", "32GB", "64GB", "128GB"]),
  "iPhone 7": s(["Jet Black", "Black", "Silver", "Gold", "Rose Gold", "(PRODUCT)RED"], ["32GB", "128GB", "256GB"]),
  "iPhone 7 Plus": s(["Jet Black", "Black", "Silver", "Gold", "Rose Gold", "(PRODUCT)RED"], ["32GB", "128GB", "256GB"]),
  "iPhone 8": s(["Space Gray", "Silver", "Gold", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone 8 Plus": s(["Space Gray", "Silver", "Gold", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone X": s(["Space Gray", "Silver"], ["64GB", "256GB"]),
  "iPhone XR": s(["Black", "White", "Blue", "Yellow", "Coral", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone XS": s(["Space Gray", "Silver", "Gold"], ["64GB", "256GB", "512GB"]),
  "iPhone XS Max": s(["Space Gray", "Silver", "Gold"], ["64GB", "256GB", "512GB"]),
  "iPhone 11": s(["Black", "White", "Green", "Yellow", "Purple", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone 11 Pro": s(["Midnight Green", "Space Gray", "Silver", "Gold"], ["64GB", "256GB", "512GB"]),
  "iPhone 11 Pro Max": s(["Midnight Green", "Space Gray", "Silver", "Gold"], ["64GB", "256GB", "512GB"]),
  "iPhone SE (2nd gen)": s(["Black", "White", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone 12 mini": s(["Black", "White", "Blue", "Green", "Purple", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone 12": s(["Black", "White", "Blue", "Green", "Purple", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone 12 Pro": s(["Pacific Blue", "Graphite", "Silver", "Gold"], ["128GB", "256GB", "512GB"]),
  "iPhone 12 Pro Max": s(["Pacific Blue", "Graphite", "Silver", "Gold"], ["128GB", "256GB", "512GB"]),
  "iPhone 13 mini": s(["Midnight", "Starlight", "Blue", "Pink", "Green", "(PRODUCT)RED"], ["128GB", "256GB", "512GB"]),
  "iPhone 13": s(["Midnight", "Starlight", "Blue", "Pink", "Green", "(PRODUCT)RED"], ["128GB", "256GB", "512GB"]),
  "iPhone 13 Pro": s(["Sierra Blue", "Graphite", "Gold", "Silver", "Alpine Green"], ["128GB", "256GB", "512GB", "1TB"]),
  "iPhone 13 Pro Max": s(["Sierra Blue", "Graphite", "Gold", "Silver", "Alpine Green"], ["128GB", "256GB", "512GB", "1TB"]),
  "iPhone SE (3rd gen)": s(["Midnight", "Starlight", "(PRODUCT)RED"], ["64GB", "128GB", "256GB"]),
  "iPhone 14": s(["Midnight", "Starlight", "Blue", "Purple", "Yellow", "(PRODUCT)RED"], ["128GB", "256GB", "512GB"]),
  "iPhone 14 Plus": s(["Midnight", "Starlight", "Blue", "Purple", "Yellow", "(PRODUCT)RED"], ["128GB", "256GB", "512GB"]),
  "iPhone 14 Pro": s(["Space Black", "Silver", "Gold", "Deep Purple"], ["128GB", "256GB", "512GB", "1TB"]),
  "iPhone 14 Pro Max": s(["Space Black", "Silver", "Gold", "Deep Purple"], ["128GB", "256GB", "512GB", "1TB"]),
  "iPhone 15": s(["Black", "Blue", "Green", "Yellow", "Pink"], ["128GB", "256GB", "512GB"]),
  "iPhone 15 Plus": s(["Black", "Blue", "Green", "Yellow", "Pink"], ["128GB", "256GB", "512GB"]),
  "iPhone 15 Pro": s(titanium15, ["128GB", "256GB", "512GB", "1TB"]),
  "iPhone 15 Pro Max": s(titanium15, ["256GB", "512GB", "1TB"]),
  "iPhone 16": s(["Black", "White", "Pink", "Teal", "Ultramarine"], ["128GB", "256GB", "512GB"]),
  "iPhone 16 Plus": s(["Black", "White", "Pink", "Teal", "Ultramarine"], ["128GB", "256GB", "512GB"]),
  "iPhone 16 Pro": s(titanium16, ["128GB", "256GB", "512GB", "1TB"]),
  "iPhone 16 Pro Max": s(titanium16, ["256GB", "512GB", "1TB"]),
  "iPhone 16e": s(["Black", "White"], ["128GB", "256GB", "512GB"]),
  "iPhone 17": s(["Black", "White", "Mist Blue", "Sage", "Lavender"], ["256GB", "512GB"]),
  "iPhone Air": s(["Space Black", "Cloud White", "Light Gold", "Sky Blue"], ["256GB", "512GB", "1TB"]),
  "iPhone 17 Pro": s(["Cosmic Orange", "Deep Blue", "Silver"], ["256GB", "512GB", "1TB"]),
  "iPhone 17 Pro Max": s(["Cosmic Orange", "Deep Blue", "Silver"], ["256GB", "512GB", "1TB", "2TB"]),
  "iPhone 17e": s(["Black", "White", "Soft Pink"], ["256GB", "512GB"]),
  "iPhone 18 Pro": s(["Black", "Silver", "Glacier", "Burgundy"], ["256GB", "512GB", "1TB", "2TB"]),
  "iPhone 18 Pro Max": s(["Black", "Silver", "Glacier", "Burgundy"], ["256GB", "512GB", "1TB", "2TB"]),
  "iPhone Duo": s(["Star White", "Night Sky"], ["256GB", "512GB", "1TB", "2TB"]),
};

export const IPHONE_MODEL_NAMES = Object.keys(IPHONE_CATALOG);

const FALLBACK_SWATCHES: Record<string, string> = {
  red: "#c81d25", blue: "#2f6fb3", green: "#4f8a5b", purple: "#8e6bab", orange: "#e6712e", pink: "#f2b8c6",
  gray: "#8e8e93", grey: "#8e8e93", yellow: "#f4d35e", gold: "#d4b27a", silver: "#d9d9db", white: "#f5f5f0", black: "#1d1d1f",
};

export function colourSwatch(name: string): string {
  const exact = IPHONE_COLOURS[name.trim()];
  if (exact) return exact;
  const lower = name.trim().toLowerCase();
  const known = Object.entries(IPHONE_COLOURS).find(([key]) => key.toLowerCase() === lower)?.[1];
  if (known) return known;
  const word = Object.keys(FALLBACK_SWATCHES).find(key => lower.includes(key));
  return word ? FALLBACK_SWATCHES[word] : "#c7c7cc";
}

export function storageBytes(value: string): number {
  const m = /^(\d+(?:\.\d+)?)\s*(GB|TB)$/i.exec(value.trim());
  if (!m) return Number.MAX_SAFE_INTEGER;
  return Number(m[1]) * (m[2].toUpperCase() === "TB" ? 1024 : 1);
}
