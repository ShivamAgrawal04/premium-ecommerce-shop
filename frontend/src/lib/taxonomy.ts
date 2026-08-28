/**
 * Single source of truth for product taxonomy.
 *
 * Collection = occasion / edit (wedding, formal…) — set on each product;
 *   page copy lives in Admin → Collections (matched by slug).
 * Category = product type (Sherwanis, Kurtas…) — set on each product;
 *   shop and collection page filters use the same values.
 */

export const PRODUCT_CATEGORIES = [
  "Blazers",
  "Sherwanis",
  "Suits",
  "Ethnic",
  "Shirts",
  "Kurtas",
  "Footwear",
  "Accessories",
  "Casual",
  "Trousers",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

/** Fallback if Admin Collections API is empty */
export const FALLBACK_COLLECTION_OPTIONS = [
  { slug: "wedding", name: "Wedding" },
  { slug: "formal", name: "Formal" },
  { slug: "casual", name: "Casual" },
  { slug: "party", name: "Party" },
  { slug: "ethnic", name: "Ethnic" },
  { slug: "suits", name: "Suits" },
] as const;

/** Merge known categories with any extra values already on products */
export function mergeCategoryOptions(extra: string[] = []): string[] {
  const set = new Set<string>(PRODUCT_CATEGORIES);
  for (const value of extra) {
    const trimmed = value.trim();
    if (trimmed) set.add(trimmed);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}
