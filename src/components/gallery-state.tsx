"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type GalleryState = readonly [number, React.Dispatch<React.SetStateAction<number>>];
const GalleryContext = createContext<GalleryState | null>(null);

export function GalleryProvider({ children }: { children: ReactNode }) {
  const state = useState(0);
  return <GalleryContext value={state}>{children}</GalleryContext>;
}

export function useGallery(): GalleryState {
  const state = useContext(GalleryContext);
  if (!state) throw new Error("useGallery needs a GalleryProvider");
  return state;
}
