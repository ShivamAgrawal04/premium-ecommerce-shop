import type { Product } from "@/data/products";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export interface ApiCatalogProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  category: string;
  collection: string;
  images: string[];
  sizes: string[];
  colors: { name: string; hex: string; images?: string[] }[];
  material: string;
  occasion: string;
  badge?: string | null;
  featured: boolean;
  newArrival: boolean;
  bestseller: boolean;
  availability: string;
}

const BADGES = new Set(["NEW", "LIMITED", "BESTSELLER", "SALE"]);

function isBadge(value: string | null | undefined): Product["badge"] | undefined {
  if (!value || !BADGES.has(value)) return undefined;
  return value as Product["badge"];
}

export function mapApiProduct(product: ApiCatalogProduct): Product {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    description: product.description,
    price: product.price,
    compareAtPrice: product.compareAtPrice ?? undefined,
    currency: product.currency || "INR",
    category: product.category,
    collection: product.collection,
    images: product.images?.length
      ? product.images
      : ["/images/products/blazer-1.jpg"],
    sizes: product.sizes?.length ? product.sizes : ["M", "L", "XL"],
    colors: product.colors?.length
      ? product.colors
      : [{ name: "Default", hex: "#1B2A4A" }],
    material: product.material,
    occasion: product.occasion,
    badge: isBadge(product.badge),
    featured: product.featured,
    newArrival: product.newArrival,
    bestseller: product.bestseller,
    availability:
      product.availability === "limited" ||
      product.availability === "made-to-order"
        ? product.availability
        : "in-stock",
  };
}

interface CatalogApiResponse {
  success: boolean;
  data: ApiCatalogProduct[];
}

export async function fetchCatalogProducts(): Promise<Product[]> {
  if (!API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured");
  }

  const response = await fetch(`${API_URL}/content/products`, {
    next: { revalidate: 300 },
  });

  if (!response.ok) {
    throw new Error(`Failed to load catalog (${response.status})`);
  }

  const payload = (await response.json()) as CatalogApiResponse;
  if (!payload.success || !Array.isArray(payload.data)) {
    throw new Error("Invalid catalog response from API");
  }

  return payload.data.map(mapApiProduct);
}

export async function fetchCatalogProductBySlug(
  slug: string,
): Promise<Product | null> {
  if (!API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured");
  }

  const response = await fetch(
    `${API_URL}/content/products/${encodeURIComponent(slug)}`,
    { next: { revalidate: 300 } },
  );

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Failed to load product (${response.status})`);
  }

  const payload = (await response.json()) as {
    success: boolean;
    data: ApiCatalogProduct;
  };

  if (!payload.success || !payload.data) {
    return null;
  }

  return mapApiProduct(payload.data);
}

/** Client-side fetch for browser catalog provider (no Next.js cache). */
export async function fetchCatalogProductsClient(): Promise<Product[]> {
  if (!API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured");
  }

  const response = await fetch(`${API_URL}/content/products`, {
    credentials: "omit",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to load catalog (${response.status})`);
  }

  const payload = (await response.json()) as CatalogApiResponse;
  if (!payload.success || !Array.isArray(payload.data)) {
    throw new Error("Invalid catalog response from API");
  }

  return payload.data.map(mapApiProduct);
}
