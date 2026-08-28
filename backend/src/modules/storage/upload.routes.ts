import { Router } from 'express';
import { authenticate } from '@/middlewares/auth.js';
import { requireVerifiedUser } from '@/middlewares/require-verified-user.js';
import { validate } from '@/middlewares/validate.js';
import { asyncHandler } from '@/shared/utils/async-handler.js';
import { UploadController } from './upload.controller.js';
import { signUploadSchema, deleteUploadSchema } from './upload.schema.js';

const router = Router();

/** Issues a presigned URL — the browser uploads the file directly to Supabase/S3/R2. */
router.post(
  '/sign',
  authenticate,
  requireVerifiedUser,
  validate(signUploadSchema),
  asyncHandler(UploadController.signUpload),
);

router.post(
  '/delete',
  authenticate,
  requireVerifiedUser,
  validate(deleteUploadSchema),
  asyncHandler(UploadController.deleteUpload),
);

export default router;
