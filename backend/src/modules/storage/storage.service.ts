import { randomUUID } from 'node:crypto';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from '@/config/env.js';
import { ApiError } from '@/shared/errors/api-error.js';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

export const ALLOWED_IMAGE_TYPES = Object.keys(MIME_EXTENSIONS);

let s3Client: S3Client | null = null;

function getClient(): S3Client {
  if (!s3Client) {
    s3Client = new S3Client({
      region: env.STORAGE_REGION,
      credentials: {
        accessKeyId: env.STORAGE_ACCESS_KEY_ID,
        secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
      },
      ...(env.STORAGE_ENDPOINT
        ? {
            endpoint: env.STORAGE_ENDPOINT,
            forcePathStyle: env.STORAGE_PROVIDER !== 'aws',
          }
        : {}),
    });
  }
  return s3Client;
}

function buildPublicUrl(key: string): string {
  return `${env.STORAGE_PUBLIC_URL.replace(/\/$/, '')}/${key}`;
}

export function publicUrlToStorageKey(publicUrl: string): string | null {
  const base = env.STORAGE_PUBLIC_URL.replace(/\/$/, '');
  const normalized = publicUrl.trim();
  if (!normalized.startsWith(`${base}/`)) {
    return null;
  }
  const key = normalized.slice(base.length + 1);
  return key.length ? key : null;
}

export async function deleteUploadedImageByUrl(publicUrl: string): Promise<boolean> {
  const key = publicUrlToStorageKey(publicUrl);
  if (!key) {
    return false;
  }
  await deleteImage(key);
  return true;
}

function buildObjectKey(
  mimeType: string,
  folder: string,
  userId?: string,
): string {
  const extension = MIME_EXTENSIONS[mimeType];
  if (!extension) {
    throw ApiError.badRequest('Unsupported image type. Use JPEG, PNG, WebP, or GIF.');
  }

  if (folder === 'avatars' || folder === 'reviews') {
    if (!userId) {
      throw ApiError.internal('Authenticated user required for personal uploads');
    }
    return `${folder}/${userId}/${randomUUID()}.${extension}`;
  }

  return `${folder}/${randomUUID()}.${extension}`;
}

export function isStorageConfigured(): boolean {
  return Boolean(
    env.STORAGE_ACCESS_KEY_ID &&
      env.STORAGE_SECRET_ACCESS_KEY &&
      env.STORAGE_BUCKET &&
      env.STORAGE_PUBLIC_URL &&
      !env.STORAGE_PUBLIC_URL.includes('YOUR_PROJECT_REF'),
  );
}

/** Returns a presigned URL so the browser uploads directly to storage (no file through this server). */
export async function createPresignedUpload(
  mimeType: string,
  folder: 'products' | 'collections' | 'reviews' | 'avatars',
  options?: { userId?: string; fileSize?: number },
): Promise<{ uploadUrl: string; publicUrl: string; key: string }> {
  if (!isStorageConfigured()) {
    throw ApiError.internal(
      'Object storage is not configured. Set STORAGE_PUBLIC_URL and other storage vars in .env.',
    );
  }

  const key = buildObjectKey(mimeType, folder, options?.userId);
  const command = new PutObjectCommand({
    Bucket: env.STORAGE_BUCKET,
    Key: key,
    ContentType: mimeType,
    ...(options?.fileSize ? { ContentLength: options.fileSize } : {}),
  });

  const uploadUrl = await getSignedUrl(getClient(), command, { expiresIn: 600 });

  return { uploadUrl, publicUrl: buildPublicUrl(key), key };
}

export async function deleteImage(key: string): Promise<void> {
  if (!isStorageConfigured()) return;

  await getClient().send(
    new DeleteObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: key,
    }),
  );
}

/** Server-side upload (e.g. generated PDF invoices) to Supabase/S3. */
export async function uploadBuffer(options: {
  buffer: Buffer;
  folder: string;
  fileName: string;
  contentType: string;
}): Promise<{ publicUrl: string; key: string }> {
  if (!isStorageConfigured()) {
    throw ApiError.internal(
      'Object storage is not configured. Set STORAGE_* vars in backend .env for PDF uploads.',
    );
  }

  const safeName = options.fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  const key = `${options.folder}/${safeName}`;

  await getClient().send(
    new PutObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: key,
      Body: options.buffer,
      ContentType: options.contentType,
      ContentLength: options.buffer.length,
    }),
  );

  return { publicUrl: buildPublicUrl(key), key };
}
