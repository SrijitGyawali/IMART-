"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { getPublishedCartIds } from "@/app/(store)/checkout/actions";
import type { CartItem } from "@/lib/types";

const STORAGE_KEY = "imart-cart";
const EMPTY: CartItem[] = [];

const listeners = new Set<() => void>();
let cached: CartItem[] | null = null;

function readCart(): CartItem[] {
  if (cached) return cached;
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    cached = Array.isArray(parsed) ? (parsed as CartItem[]) : EMPTY;
  } catch {
    cached = EMPTY;
  }
  return cached;
}

function writeCart(next: CartItem[]) {
  cached = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
  }
  listeners.forEach((listener) => listener());
}

const updateCart = (change: (items: CartItem[]) => CartItem[]) => writeCart(change(readCart()));

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    cached = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
  hydrated: boolean;
}

const actions = {
  addItem: (item: Omit<CartItem, "quantity">, quantity = 1) =>
    updateCart((prev) => {
      const existing = prev.find((i) => i.productId === item.productId);
      if (existing) {
        return prev.map((i) => (i.productId === item.productId ? { ...i, quantity: i.quantity + quantity } : i));
      }
      return [...prev, { ...item, quantity }];
    }),
  removeItem: (productId: string) => updateCart((prev) => prev.filter((i) => i.productId !== productId)),
  setQuantity: (productId: string, quantity: number) =>
    updateCart((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
    ),
  clear: () => writeCart(EMPTY),
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const savedItems = useSyncExternalStore(subscribe, readCart, () => EMPTY);
  const [hydrated, setHydrated] = useState(false);
  const items = hydrated ? savedItems : EMPTY;

  useEffect(() => {
    let disposed = false;
    const ids = [...new Set(readCart().map(item => item.productId))];
    const batchSize = 100;
    const batches = Array.from({ length: Math.ceil(ids.length / batchSize) }, (_, index) =>
      ids.slice(index * batchSize, (index + 1) * batchSize),
    );
    Promise.all(batches.map(getPublishedCartIds)).then(results => {
      if (disposed || results.some(result => result === null)) return;
      const published = new Set(results.flatMap(result => result ?? []));
      const hidden = new Set(ids.filter(id => !published.has(id)));
      if (hidden.size) updateCart(current => current.filter(item => !hidden.has(item.productId)));
    }).catch(() => {
      // Keep the saved cart if verification is temporarily unavailable.
    }).finally(() => {
      if (!disposed) setHydrated(true);
    });
    return () => { disposed = true; };
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      total: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      hydrated,
      ...actions,
    }),
    [items, hydrated],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
