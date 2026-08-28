import { and, asc, desc, eq, gte, isNull, or } from 'drizzle-orm';
import { db } from '@/db/index.js';
import {
  collections,
  leads,
  offers,
  productCategories,
  products,
  reviews,
  siteSettings,
  users,
  wishlists,
} from '@/db/schema/index.js';
import { ApiError } from '@/shared/errors/api-error.js';
import type {
  CategoryInput,
  CollectionInput,
  LeadInput,
  OfferInput,
  ProductInput,
  SiteSettingsInput,
} from './admin.schema.js';
import { CatalogService } from '@/modules/catalog/catalog.service.js';
import {
  deleteAllProductImages,
  deleteRemovedProductImages,
} from './product-images.util.js';
import {
  DEFAULT_COLLECTIONS,
  DEFAULT_OFFERS,
  DEFAULT_PRODUCT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
} from './content-defaults.js';

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

/** pg date → YYYY-MM-DD without UTC day-shift */
function toDateOnly(value: unknown): string | null {
  if (value == null || value === '') return null;
  if (typeof value === 'string') return value.slice(0, 10);
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    const y = value.getFullYear();
    const m = String(value.getMonth() + 1).padStart(2, '0');
    const d = String(value.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return String(value).slice(0, 10);
}

function mapOfferRow<T extends { expiresAt?: unknown }>(row: T) {
  return { ...row, expiresAt: toDateOnly(row.expiresAt) };
}

export class AdminService {
  static publishedProducts() {
    return CatalogService.getPublishedProducts();
  }
  static async productReviews(productSlug: string) { const product = await db.query.products.findFirst({ where: eq(products.slug, productSlug) }); return product ? db.query.reviews.findMany({ where: and(eq(reviews.productId, product.id), eq(reviews.approved, true)), orderBy: desc(reviews.createdAt) }) : []; }
  static async createLead(input: LeadInput) { const [lead] = await db.insert(leads).values(input).returning(); return lead; }
  static async createReview(productSlug: string, userId: string, input: { rating: number; title?: string; body: string; images?: string[] }) { const product = await db.query.products.findFirst({ where: eq(products.slug, productSlug) }); const user = await db.query.users.findFirst({ where: eq(users.id, userId) }); if (!product || !user) throw ApiError.notFound('Product or user not found'); const [review] = await db.insert(reviews).values({ ...input, images: input.images ?? [], productId: product.id, userId, name: user.name ?? 'Customer', email: user.email }).returning(); return review; }
  static wishlist(userId: string) { return db.select({ id: wishlists.id, product: products }).from(wishlists).innerJoin(products, eq(wishlists.productId, products.id)).where(eq(wishlists.userId, userId)); }
  static async addWishlist(userId: string, productSlug: string) { const product = await db.query.products.findFirst({ where: eq(products.slug, productSlug) }); if (!product) throw ApiError.notFound('Product not found'); const [item] = await db.insert(wishlists).values({ userId, productId: product.id }).onConflictDoNothing().returning(); return item; }
  static async removeWishlist(userId: string, productSlug: string) { const product = await db.query.products.findFirst({ where: eq(products.slug, productSlug) }); if (product) await db.delete(wishlists).where(and(eq(wishlists.userId, userId), eq(wishlists.productId, product.id))); }
  static listProducts() { return db.query.products.findMany({ orderBy: desc(products.createdAt) }); }
  static async createProduct(input: ProductInput) {
    const [product] = await db.insert(products).values(input).returning();
    await CatalogService.invalidateCatalog();
    return product;
  }
  static async updateProduct(id: string, input: Partial<ProductInput>) {
    const existing = await db.query.products.findFirst({ where: eq(products.id, id) });
    if (!existing) throw ApiError.notFound('Product not found');

    const updates = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ) as Partial<ProductInput>;

    const [product] = await db
      .update(products)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    if (!product) throw ApiError.notFound('Product not found');

    if (input.images !== undefined || input.colors !== undefined) {
      await deleteRemovedProductImages(existing, product);
    }

    await CatalogService.invalidateCatalog();
    return product;
  }
  static async deleteProduct(id: string) {
    const existing = await db.query.products.findFirst({ where: eq(products.id, id) });
    if (!existing) throw ApiError.notFound('Product not found');

    await deleteAllProductImages(existing);
    await db.delete(products).where(eq(products.id, id));
    await CatalogService.invalidateCatalog();
  }
  static listLeads() { return db.query.leads.findMany({ orderBy: desc(leads.createdAt) }); }
  static async updateLead(id: string, status: 'new' | 'contacted' | 'confirmed') { const [lead] = await db.update(leads).set({ status, updatedAt: new Date() }).where(eq(leads.id, id)).returning(); if (!lead) throw ApiError.notFound('Lead not found'); return lead; }
  static async deleteLead(id: string) { const [lead] = await db.delete(leads).where(eq(leads.id, id)).returning(); if (!lead) throw ApiError.notFound('Lead not found'); }
  static listReviews() { return db.query.reviews.findMany({ orderBy: desc(reviews.createdAt) }); }
  static async moderateReview(id: string, approved: boolean) { const [review] = await db.update(reviews).set({ approved, updatedAt: new Date() }).where(eq(reviews.id, id)).returning(); if (!review) throw ApiError.notFound('Review not found'); return review; }

  private static async ensureCollectionsSeeded() {
    const existing = await db.query.collections.findMany({ limit: 1 });
    if (existing.length === 0) {
      await db.insert(collections).values(DEFAULT_COLLECTIONS);
    }
  }

  private static async ensureOffersSeeded() {
    const existing = await db.query.offers.findMany({ limit: 1 });
    if (existing.length === 0) {
      await db.insert(offers).values(DEFAULT_OFFERS);
    }
  }

  static async listCollections() {
    await AdminService.ensureCollectionsSeeded();
    return db.query.collections.findMany({ orderBy: [asc(collections.sortOrder), asc(collections.name)] });
  }

  static async listPublishedCollections() {
    await AdminService.ensureCollectionsSeeded();
    return db.query.collections.findMany({
      where: eq(collections.published, true),
      orderBy: [asc(collections.sortOrder), asc(collections.name)],
    });
  }

  static async getPublishedCollectionBySlug(slug: string) {
    await AdminService.ensureCollectionsSeeded();
    return db.query.collections.findFirst({
      where: and(eq(collections.slug, slug), eq(collections.published, true)),
    });
  }

  static async createCollection(input: CollectionInput) {
    const [row] = await db.insert(collections).values(input).returning();
    return row;
  }

  static async updateCollection(id: string, input: Partial<CollectionInput>) {
    const updates = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ) as Partial<CollectionInput>;
    const [row] = await db
      .update(collections)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(collections.id, id))
      .returning();
    if (!row) throw ApiError.notFound('Collection not found');
    return row;
  }

  static async deleteCollection(id: string) {
    const [row] = await db.delete(collections).where(eq(collections.id, id)).returning();
    if (!row) throw ApiError.notFound('Collection not found');
  }

  static async listOffers() {
    await AdminService.ensureOffersSeeded();
    const rows = await db.query.offers.findMany({
      orderBy: [asc(offers.sortOrder), desc(offers.createdAt)],
    });
    return rows.map(mapOfferRow);
  }

  static async listPublishedOffers() {
    await AdminService.ensureOffersSeeded();
    const today = todayIsoDate();
    const rows = await db.query.offers.findMany({
      where: and(
        eq(offers.published, true),
        or(isNull(offers.expiresAt), gte(offers.expiresAt, today)),
      ),
      orderBy: [asc(offers.sortOrder), desc(offers.createdAt)],
    });
    return rows.map(mapOfferRow);
  }

  static async createOffer(input: OfferInput) {
    const [row] = await db.insert(offers).values({
      ...input,
      collection: input.collection ?? null,
      code: input.code ?? null,
      expiresAt: input.expiresAt ?? null,
      terms: input.terms ?? '',
      validUntil:
        input.validUntil ||
        (input.expiresAt ? `Valid until ${input.expiresAt}` : 'While stocks last'),
    }).returning();
    return mapOfferRow(row);
  }

  static async updateOffer(id: string, input: Partial<OfferInput>) {
    const updates = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ) as Partial<OfferInput>;
    const [row] = await db
      .update(offers)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(offers.id, id))
      .returning();
    if (!row) throw ApiError.notFound('Offer not found');
    return mapOfferRow(row);
  }

  static async deleteOffer(id: string) {
    const [row] = await db.delete(offers).where(eq(offers.id, id)).returning();
    if (!row) throw ApiError.notFound('Offer not found');
  }

  private static async ensureCategoriesSeeded() {
    const existing = await db.query.productCategories.findMany({ limit: 1 });
    if (existing.length === 0) {
      await db.insert(productCategories).values(DEFAULT_PRODUCT_CATEGORIES);
    }
  }

  static async listCategories() {
    await AdminService.ensureCategoriesSeeded();
    return db.query.productCategories.findMany({
      orderBy: [asc(productCategories.sortOrder), asc(productCategories.name)],
    });
  }

  static async listPublishedCategories() {
    await AdminService.ensureCategoriesSeeded();
    return db.query.productCategories.findMany({
      where: eq(productCategories.published, true),
      orderBy: [asc(productCategories.sortOrder), asc(productCategories.name)],
    });
  }

  static async createCategory(input: CategoryInput) {
    try {
      const [row] = await db.insert(productCategories).values(input).returning();
      return row;
    } catch {
      throw ApiError.conflict('A category with this name already exists');
    }
  }

  static async updateCategory(id: string, input: Partial<CategoryInput>) {
    const updates = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ) as Partial<CategoryInput>;
    try {
      const [row] = await db
        .update(productCategories)
        .set({ ...updates, updatedAt: new Date() })
        .where(eq(productCategories.id, id))
        .returning();
      if (!row) throw ApiError.notFound('Category not found');
      return row;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw ApiError.conflict('A category with this name already exists');
    }
  }

  static async deleteCategory(id: string) {
    const [row] = await db
      .delete(productCategories)
      .where(eq(productCategories.id, id))
      .returning();
    if (!row) throw ApiError.notFound('Category not found');
  }

  private static async ensureSiteSettingsSeeded() {
    const existing = await db.query.siteSettings.findMany({ limit: 1 });
    if (existing.length === 0) {
      await db.insert(siteSettings).values(DEFAULT_SITE_SETTINGS);
    }
  }

  static async getSiteSettings() {
    await AdminService.ensureSiteSettingsSeeded();
    const row = await db.query.siteSettings.findFirst();
    if (!row) throw ApiError.notFound('Site settings not found');
    return row;
  }

  static async updateSiteSettings(input: SiteSettingsInput) {
    const current = await AdminService.getSiteSettings();
    const updates = Object.fromEntries(
      Object.entries(input).filter(([, value]) => value !== undefined),
    ) as SiteSettingsInput;
    const [row] = await db
      .update(siteSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(siteSettings.id, current.id))
      .returning();
    if (!row) throw ApiError.notFound('Site settings not found');
    return row;
  }
}