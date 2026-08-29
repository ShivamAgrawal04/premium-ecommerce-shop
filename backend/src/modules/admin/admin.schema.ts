import { z } from 'zod';

const idParam = z.object({ params: z.object({ id: z.string().uuid() }) });
const imageRef = z.string().min(1);
const colorFields = z.object({
  name: z.string().min(1),
  hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  images: z.array(imageRef).default([]).optional(),
});
const productFields = z.object({
  slug: z.string().min(1).max(255), name: z.string().min(1).max(255), description: z.string().min(1),
  price: z.number().int().nonnegative(), compareAtPrice: z.number().int().nonnegative().nullable().optional(),
  currency: z.string().length(3).default('INR'), category: z.string().min(1).max(100), collection: z.string().min(1).max(100),
  images: z.array(imageRef).default([]), sizes: z.array(z.string()).default([]),
  colors: z.array(colorFields).default([]), material: z.string().min(1).max(100), occasion: z.string().min(1).max(100),
  badge: z.enum(['NEW', 'LIMITED', 'BESTSELLER', 'SALE']).nullable().optional(), featured: z.boolean().default(false), newArrival: z.boolean().default(false), bestseller: z.boolean().default(false),
  availability: z.enum(['in-stock', 'limited', 'made-to-order']).default('in-stock'), published: z.boolean().default(true),
});
export const createProductSchema = z.object({ body: productFields });
export const updateProductSchema = z.object({ params: z.object({ id: z.string().uuid() }), body: productFields.partial() });
export const idSchema = idParam;
export const leadStatusSchema = z.object({ params: z.object({ id: z.string().uuid() }), body: z.object({ status: z.enum(['new', 'contacted', 'confirmed']) }) });
export const moderationSchema = z.object({ params: z.object({ id: z.string().uuid() }), body: z.object({ approved: z.boolean() }) });
export const createReviewSchema = z.object({ params: z.object({ productSlug: z.string().min(1) }), body: z.object({ rating: z.number().int().min(1).max(5), title: z.string().max(255).optional(), body: z.string().min(1).max(3000), images: z.array(z.string().url()).max(5).optional() }) });
export const createLeadSchema = z.object({ body: z.object({ type: z.enum(['enquiry', 'appointment', 'contact']), name: z.string().min(2).max(255), phone: z.string().min(7).max(20), email: z.string().email().optional(), occasion: z.string().max(100).optional(), date: z.string().max(10).optional(), time: z.string().max(5).optional(), service: z.string().max(100).optional(), lookingFor: z.string().max(1000).optional(), message: z.string().max(2000).optional() }) });
export type ProductInput = z.infer<typeof createProductSchema>['body'];
export type LeadInput = z.infer<typeof createLeadSchema>['body'];

const collectionFields = z.object({
  slug: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  description: z.string().min(1),
  tagline: z.string().min(1).max(255),
  heroImage: z.string().min(1),
  image: z.string().min(1),
  sortOrder: z.number().int().nonnegative().default(0),
  published: z.boolean().default(true),
});

export const createCollectionSchema = z.object({ body: collectionFields });
export const updateCollectionSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: collectionFields.partial(),
});

const offerFields = z.object({
  title: z.string().min(1).max(255),
  description: z.string().min(1),
  discount: z.string().min(1).max(100),
  collection: z.string().max(100).nullable().optional(),
  code: z.string().max(50).nullable().optional(),
  validUntil: z.string().max(100).default(''),
  expiresAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
    .nullable()
    .optional(),
  terms: z.string().max(5000).default(''),
  sortOrder: z.number().int().nonnegative().default(0),
  published: z.boolean().default(true),
});

export const createOfferSchema = z.object({ body: offerFields });
export const updateOfferSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: offerFields.partial(),
});

const categoryFields = z.object({
  name: z.string().min(1).max(100),
  sortOrder: z.number().int().nonnegative().default(0),
  published: z.boolean().default(true),
});

export const createCategorySchema = z.object({ body: categoryFields });
export const updateCategorySchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: categoryFields.partial(),
});

const siteSettingsFields = z.object({
  tagline: z.string().min(1).max(255),
  description: z.string().min(1),
  aboutHeadline: z.string().min(1).max(255),
  aboutIntro: z.string().min(1),
  aboutStoryTitle: z.string().min(1).max(255),
  aboutStory: z.string().min(1),
  address: z.string().min(1),
  phone: z.string().min(7).max(40),
  whatsappNumber: z
    .string()
    .min(10)
    .max(20)
    .regex(/^\d+$/, 'Digits only, country code included (e.g. 919399739395)'),
  email: z.string().email(),
  hoursWeekdays: z.string().min(1).max(100),
  hoursWeekends: z.string().min(1).max(100),
});

export const updateSiteSettingsSchema = z.object({ body: siteSettingsFields.partial() });

export const createStaffUserSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(255),
    email: z.string().email(),
    password: z.string().min(8).max(128),
    phone: z.string().min(7).max(20).optional().nullable(),
    role: z.enum(['admin', 'user']).default('admin'),
  }),
});

export const updateStaffUserSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    name: z.string().min(2).max(255).optional(),
    email: z.string().email().nullable().optional(),
    phone: z.string().min(7).max(20).nullable().optional(),
    avatarUrl: z.string().url().nullable().optional(),
    role: z.enum(['admin', 'user']).optional(),
    emailVerified: z.boolean().optional(),
    phoneVerified: z.boolean().optional(),
    password: z.string().min(8).max(128).optional(),
  }),
});

export const createBillSchema = z.object({
  body: z.object({
    customerName: z.string().min(2).max(255),
    customerPhone: z
      .string()
      .trim()
      .transform((value) => value.replace(/\D/g, ''))
      .pipe(
        z
          .string()
          .min(10, 'Enter phone with country code (e.g. 919876543210)')
          .max(15, 'Phone number is too long'),
      ),
    customerEmail: z.string().email().nullable().optional(),
    amount: z.number().int().positive(),
    description: z.string().max(2000).optional(),
    items: z
      .array(
        z.object({
          label: z.string().min(1).max(255),
          amount: z.number().int().nonnegative(),
        }),
      )
      .max(50)
      .optional(),
    notes: z.string().max(2000).optional(),
  }),
});

export type CollectionInput = z.infer<typeof createCollectionSchema>['body'];
export type OfferInput = z.infer<typeof createOfferSchema>['body'];
export type CategoryInput = z.infer<typeof createCategorySchema>['body'];
export type SiteSettingsInput = z.infer<typeof updateSiteSettingsSchema>['body'];
