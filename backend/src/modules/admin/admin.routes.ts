import { Router } from 'express';
import { authenticate, authorize } from '@/middlewares/auth.js';
import { validate } from '@/middlewares/validate.js';
import { asyncHandler } from '@/shared/utils/async-handler.js';
import { ROLES } from '@/shared/roles.js';
import { AdminController } from './admin.controller.js';
import {
  createBillSchema,
  createCategorySchema,
  createCollectionSchema,
  createOfferSchema,
  createProductSchema,
  createStaffUserSchema,
  idSchema,
  leadStatusSchema,
  moderationSchema,
  updateCategorySchema,
  updateCollectionSchema,
  updateOfferSchema,
  updateProductSchema,
  updateSiteSettingsSchema,
  updateStaffUserSchema,
} from './admin.schema.js';

const router = Router();
router.use(authenticate, authorize(ROLES.ADMIN, ROLES.SUPER_ADMIN));

router.get('/products', asyncHandler(AdminController.products));
router.post('/products', validate(createProductSchema), asyncHandler(AdminController.createProduct));
router.patch('/products/:id', validate(updateProductSchema), asyncHandler(AdminController.updateProduct));
router.delete('/products/:id', validate(idSchema), asyncHandler(AdminController.deleteProduct));

router.get('/leads', asyncHandler(AdminController.leads));
router.patch('/leads/:id', validate(leadStatusSchema), asyncHandler(AdminController.updateLead));
router.delete('/leads/:id', validate(idSchema), asyncHandler(AdminController.deleteLead));

router.get('/reviews', asyncHandler(AdminController.reviews));
router.patch('/reviews/:id', validate(moderationSchema), asyncHandler(AdminController.moderateReview));

router.get('/collections', asyncHandler(AdminController.collections));
router.post('/collections', validate(createCollectionSchema), asyncHandler(AdminController.createCollection));
router.patch('/collections/:id', validate(updateCollectionSchema), asyncHandler(AdminController.updateCollection));
router.delete('/collections/:id', validate(idSchema), asyncHandler(AdminController.deleteCollection));

router.get('/offers', asyncHandler(AdminController.offers));
router.post('/offers', validate(createOfferSchema), asyncHandler(AdminController.createOffer));
router.patch('/offers/:id', validate(updateOfferSchema), asyncHandler(AdminController.updateOffer));
router.delete('/offers/:id', validate(idSchema), asyncHandler(AdminController.deleteOffer));

router.get('/categories', asyncHandler(AdminController.categories));
router.post('/categories', validate(createCategorySchema), asyncHandler(AdminController.createCategory));
router.patch('/categories/:id', validate(updateCategorySchema), asyncHandler(AdminController.updateCategory));
router.delete('/categories/:id', validate(idSchema), asyncHandler(AdminController.deleteCategory));

router.get('/site-settings', asyncHandler(AdminController.siteSettings));
// Website settings are locked to super_admin only
router.patch(
  '/site-settings',
  authorize(ROLES.SUPER_ADMIN),
  validate(updateSiteSettingsSchema),
  asyncHandler(AdminController.updateSiteSettings),
);

// User / admin management — super_admin only
router.get('/users', authorize(ROLES.SUPER_ADMIN), asyncHandler(AdminController.users));
router.post(
  '/users',
  authorize(ROLES.SUPER_ADMIN),
  validate(createStaffUserSchema),
  asyncHandler(AdminController.createUser),
);
router.patch(
  '/users/:id',
  authorize(ROLES.SUPER_ADMIN),
  validate(updateStaffUserSchema),
  asyncHandler(AdminController.updateUser),
);

// Billing — admin + super_admin
router.get('/bills', asyncHandler(AdminController.bills));
router.post('/bills', validate(createBillSchema), asyncHandler(AdminController.createBill));
router.post('/bills/:id/send', validate(idSchema), asyncHandler(AdminController.sendBill));
router.delete('/bills/:id', validate(idSchema), asyncHandler(AdminController.deleteBill));

export default router;
