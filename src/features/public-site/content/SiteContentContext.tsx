"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_IMAGES, DEFAULT_TEXTS } from "@/lib/page-content";

const SiteContent = createContext({
  texts: DEFAULT_TEXTS,
  images: DEFAULT_IMAGES,
});

export function SiteContentProvider({
  value,
  children,
}: {
  value: { texts: Record<string, string>; images: Record<string, string> };
  children: ReactNode;
}) {
  return <SiteContent.Provider value={value}>{children}</SiteContent.Provider>;
}

export const useSiteContent = () => useContext(SiteContent);
