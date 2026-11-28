export const contentKinds = ["banner", "article", "location", "faq", "page", "review"] as const;

export type ContentKind = (typeof contentKinds)[number];

export type StoreContent = {
  id: string;
  kind: ContentKind;
  slug: string;
  title: string;
  summary: string;
  body: string;
  image_url: string | null;
  link_url: string | null;
  sort_order: number;
  metadata: Record<string, string | number | boolean | null>;
  product_id: string | null;
};

export type StorefrontCategory = {
  id: string;
  name: string;
  slug: string;
  parent_id: string | null;
  image_url: string | null;
  sort_order: number;
};
