import { desc, eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { products } from '@/db/schema/index.js';
import { env } from '@/config/env.js';
import { ApiError } from '@/shared/errors/api-error.js';
import { CacheService, CATALOG_CACHE_KEY } from './cache.service.js';

export class CatalogService {
  static async getPublishedProducts() {
    const cached = await CacheService.get(CATALOG_CACHE_KEY);
    if (cached) {
      return JSON.parse(cached) as Awaited<ReturnType<typeof CatalogService.loadPublishedProducts>>;
    }

    const fresh = await this.loadPublishedProducts();
    await CacheService.set(
      CATALOG_CACHE_KEY,
      JSON.stringify(fresh),
      env.CATALOG_CACHE_TTL_SECONDS,
    );
    return fresh;
  }

  static async getPublishedProductBySlug(slug: string) {
    const items = await this.getPublishedProducts();
    return items.find((product) => product.slug === slug) ?? null;
  }

  static async invalidateCatalog() {
    await CacheService.del(CATALOG_CACHE_KEY);
  }

  private static loadPublishedProducts() {
    return db.query.products.findMany({
      where: eq(products.published, true),
      orderBy: desc(products.createdAt),
    });
  }

  static async requirePublishedProductBySlug(slug: string) {
    const product = await this.getPublishedProductBySlug(slug);
    if (!product) {
      throw ApiError.notFound('Product not found');
    }
    return product;
  }
}
