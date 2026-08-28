import { deleteUploadedImageByUrl } from '@/modules/storage/storage.service.js';

type ProductImagesSource = {
  images?: string[];
  colors?: Array<{ images?: string[] }>;
};

export function collectProductImageUrls(product: ProductImagesSource): Set<string> {
  const urls = new Set<string>();
  for (const image of product.images ?? []) {
    if (image) urls.add(image);
  }
  for (const color of product.colors ?? []) {
    for (const image of color.images ?? []) {
      if (image) urls.add(image);
    }
  }
  return urls;
}

export async function deleteRemovedProductImages(
  before: ProductImagesSource,
  after: ProductImagesSource,
): Promise<void> {
  const previous = collectProductImageUrls(before);
  const next = collectProductImageUrls(after);

  for (const url of previous) {
    if (!next.has(url)) {
      try {
        await deleteUploadedImageByUrl(url);
      } catch {
        // Storage cleanup is best-effort; DB update should still succeed.
      }
    }
  }
}

export async function deleteAllProductImages(product: ProductImagesSource): Promise<void> {
  for (const url of collectProductImageUrls(product)) {
    try {
      await deleteUploadedImageByUrl(url);
    } catch {
      // best-effort
    }
  }
}
