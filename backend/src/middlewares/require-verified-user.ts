import type { Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '@/db/index.js';
import { users } from '@/db/schema/index.js';
import { ApiError } from '@/shared/errors/api-error.js';
import type { AuthenticatedRequest } from '@/shared/types/index.js';

export function isUserVerified(user: {
  emailVerified: boolean;
  phoneVerified: boolean;
}): boolean {
  return user.emailVerified || user.phoneVerified;
}

export const requireVerifiedUser = async (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
) => {
  if (!req.user?.userId) {
    next(ApiError.unauthorized());
    return;
  }

  const user = await db.query.users.findFirst({
    where: eq(users.id, req.user.userId),
  });

  if (!user) {
    next(ApiError.notFound('User not found'));
    return;
  }

  if (!isUserVerified(user)) {
    next(
      ApiError.forbidden(
        'Your account is not verified. Please verify your email or phone number first.',
      ),
    );
    return;
  }

  next();
};
