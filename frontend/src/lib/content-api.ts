import type { Collection } from "@/data/collections";
import type { Offer } from "@/data/offers";
import { collections as fallbackCollections } from "@/data/collections";
import { offers as fallbackOffers } from "@/data/offers";
import { siteConfig } from "@/config/site";
import type { SiteSettings } from "@/lib/api";
import { PRODUCT_CATEGORIES } from "@/lib/taxonomy";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

interface ApiCollection {
  id: string;
  slug: string;
  name: string;
  description: string;
  tagline: string;
  heroImage: string;
  image: string;
}

interface ApiOffer {
  id: string;
  title: string;
  description: string;
  discount: string;
  collection?: string | null;
  code?: string | null;
  validUntil: string;
  expiresAt?: string | null;
  terms?: string | null;
}

function mapCollection(row: ApiCollection): Collection {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    tagline: row.tagline,
    heroImage: row.heroImage,
    image: row.image,
  };
}

function mapOffer(row: ApiOffer): Offer {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    discount: row.discount,
    collection: row.collection ?? undefined,
    code: row.code ?? undefined,
    validUntil: row.validUntil || (row.expiresAt ? `Until ${row.expiresAt}` : "While stocks last"),
    expiresAt: row.expiresAt ?? null,
    terms: row.terms ?? "",
  };
}

export async function fetchCollections(): Promise<Collection[]> {
  if (!API_URL) return fallbackCollections;

  try {
    const response = await fetch(`${API_URL}/content/collections`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) return fallbackCollections;
    const payload = (await response.json()) as {
      success: boolean;
      data: ApiCollection[];
    };
    if (!payload.success || !Array.isArray(payload.data) || !payload.data.length) {
      return fallbackCollections;
    }
    return payload.data.map(mapCollection);
  } catch {
    return fallbackCollections;
  }
}

export async function fetchCollectionBySlug(
  slug: string,
): Promise<Collection | null> {
  if (!API_URL) {
    return fallbackCollections.find((c) => c.slug === slug) ?? null;
  }

  try {
    const response = await fetch(
      `${API_URL}/content/collections/${encodeURIComponent(slug)}`,
      { next: { revalidate: 60 } },
    );
    if (response.status === 404) return null;
    if (!response.ok) {
      return fallbackCollections.find((c) => c.slug === slug) ?? null;
    }
    const payload = (await response.json()) as {
      success: boolean;
      data: ApiCollection;
    };
    if (!payload.success || !payload.data) return null;
    return mapCollection(payload.data);
  } catch {
    return fallbackCollections.find((c) => c.slug === slug) ?? null;
  }
}

export async function fetchOffers(): Promise<Offer[]> {
  if (!API_URL) return fallbackOffers.map((o) => ({ ...o, terms: "", expiresAt: null }));

  try {
    const response = await fetch(`${API_URL}/content/offers`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) return fallbackOffers.map((o) => ({ ...o, terms: "", expiresAt: null }));
    const payload = (await response.json()) as {
      success: boolean;
      data: ApiOffer[];
    };
    if (!payload.success || !Array.isArray(payload.data) || !payload.data.length) {
      return fallbackOffers.map((o) => ({ ...o, terms: "", expiresAt: null }));
    }
    return payload.data.map(mapOffer);
  } catch {
    return fallbackOffers.map((o) => ({ ...o, terms: "", expiresAt: null }));
  }
}

export async function fetchCategoryNames(): Promise<string[]> {
  if (!API_URL) return [...PRODUCT_CATEGORIES];

  try {
    const response = await fetch(`${API_URL}/content/categories`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) return [...PRODUCT_CATEGORIES];
    const payload = (await response.json()) as {
      success: boolean;
      data: Array<{ name: string }>;
    };
    if (!payload.success || !Array.isArray(payload.data) || !payload.data.length) {
      return [...PRODUCT_CATEGORIES];
    }
    return payload.data.map((row) => row.name);
  } catch {
    return [...PRODUCT_CATEGORIES];
  }
}

export function fallbackSiteSettings(): SiteSettings {
  return {
    id: "fallback",
    tagline: siteConfig.tagline,
    description: siteConfig.description,
    aboutHeadline: "The story behind\nThe Gentleman Store",
    aboutIntro:
      "Premium menswear from Bhind — tailored taste, honest craft, and service that feels personal.",
    aboutStoryTitle: "A commitment to dressing well",
    aboutStory:
      "The Gentleman Store was born from a simple belief: every man deserves well-crafted clothing that reflects his taste and ambition.\n\nBased in Bhind, we curate traditional Indian wear and contemporary Western formalwear — selected for quality, fit, and lasting style.\n\nOur stylists understand that dressing well is personal. We help you find pieces that feel authentically you.",
    address: siteConfig.location.address,
    phone: siteConfig.location.phone,
    whatsappNumber: siteConfig.whatsappNumber,
    email: siteConfig.location.email,
    hoursWeekdays: siteConfig.hours.weekdays,
    hoursWeekends: siteConfig.hours.weekends,
  };
}

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (!API_URL) return fallbackSiteSettings();

  try {
    const response = await fetch(`${API_URL}/content/site-settings`, {
      next: { revalidate: 30 },
    });
    if (!response.ok) return fallbackSiteSettings();
    const payload = (await response.json()) as {
      success: boolean;
      data: SiteSettings;
    };
    if (!payload.success || !payload.data) return fallbackSiteSettings();
    return payload.data;
  } catch {
    return fallbackSiteSettings();
  }
}
