import type { Response } from 'express';
import type { AuthenticatedRequest } from '@/shared/types/index.js';
import { env } from '@/config/env.js';
import { ApiError } from '@/shared/errors/api-error.js';
import { ApiResponse } from '@/shared/utils/api-response.js';
import { isStaffRole } from '@/shared/roles.js';
import {
  createPresignedUpload,
  deleteUploadedImageByUrl,
  publicUrlToStorageKey,
} from './storage.service.js';

function canDeleteStorageKey(
  key: string,
  user: NonNullable<AuthenticatedRequest['user']>,
): boolean {
  if (isStaffRole(user.role)) {
    return true;
  }

  const [folder, ownerId] = key.split('/');

  if (folder === 'products' || folder === 'collections') {
    return false;
  }

  if (folder === 'avatars' || folder === 'reviews') {
    return ownerId === user.userId;
  }

  return false;
}

export class UploadController {
  static signUpload = async (req: AuthenticatedRequest, res: Response) => {
    const { folder, contentType, fileSize } = req.body as {
      folder: 'products' | 'collections' | 'reviews' | 'avatars';
      contentType: string;
      fileSize: number;
    };

    if (
      (folder === 'products' || folder === 'collections') &&
      !isStaffRole(req.user?.role)
    ) {
      throw ApiError.forbidden('Only admins can upload product and collection images');
    }

    if (!req.user?.userId) {
      throw ApiError.unauthorized('Authentication required');
    }

    const maxBytes = env.MAX_UPLOAD_SIZE_MB * 1024 * 1024;
    if (fileSize > maxBytes) {
      throw ApiError.badRequest(`Image must be ${env.MAX_UPLOAD_SIZE_MB}MB or smaller`);
    }

    const result = await createPresignedUpload(contentType, folder, {
      userId: req.user.userId,
      fileSize,
    });

    res.status(200).json(
      ApiResponse.success('Upload URL created', {
        uploadUrl: result.uploadUrl,
        publicUrl: result.publicUrl,
        key: result.key,
      }),
    );
  };

  static deleteUpload = async (req: AuthenticatedRequest, res: Response) => {
    const { url } = req.body as { url: string };
    const key = publicUrlToStorageKey(url);

    if (!key) {
      throw ApiError.badRequest('URL is not from configured object storage');
    }

    if (!req.user) {
      throw ApiError.unauthorized('Authentication required');
    }

    if (!canDeleteStorageKey(key, req.user)) {
      throw ApiError.forbidden('You can only delete your own uploads');
    }

    await deleteUploadedImageByUrl(url);
    res.status(200).json(ApiResponse.success('Image deleted'));
  };
}
