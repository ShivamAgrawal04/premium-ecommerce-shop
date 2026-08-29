import { z } from 'zod';

const allowedContentTypes = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const signUploadSchema = z.object({
  body: z.object({
    folder: z.enum(['products', 'collections', 'reviews', 'avatars']),
    contentType: z.enum(allowedContentTypes),
    fileSize: z.number().int().positive(),
  }),
});

export type SignUploadInput = z.infer<typeof signUploadSchema>['body'];

export const deleteUploadSchema = z.object({
  body: z.object({
    url: z.string().min(1),
  }),
});
