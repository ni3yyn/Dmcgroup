import { createContext, useContext, type ReactNode } from "react";
import type { SiteContent } from "./contentModel";

const PrerenderedContentContext = createContext<readonly SiteContent[]>([]);

type Props = {
  items: readonly SiteContent[];
  children: ReactNode;
};

export function PreloadedContentProvider({ items, children }: Props) {
  return (
    <PrerenderedContentContext.Provider value={items}>
      {children}
    </PrerenderedContentContext.Provider>
  );
}

export function usePrerenderedContent(slug: string): SiteContent | null {
  return useContext(PrerenderedContentContext).find((item) => item.slug === slug) ?? null;
}
