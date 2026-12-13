import { z } from 'zod';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  CLOTHING_CATEGORIES,
  DEFAULT_WARDROBE_LIMIT,
  MAX_IMAGE_SIZE_BYTES,
  MAX_WARDROBE_LIMIT,
  PROCESSING_STATUSES,
  SEASONS,
} from './constants';

export const ClothingCategorySchema = z.enum(CLOTHING_CATEGORIES);
export type ClothingCategory = z.infer<typeof ClothingCategorySchema>;

export const SeasonSchema = z.enum(SEASONS);
export type Season = z.infer<typeof SeasonSchema>;

export const ProcessingStatusSchema = z.enum(PROCESSING_STATUSES);
export type ProcessingStatus = z.infer<typeof ProcessingStatusSchema>;

export const AllowedImageMimeTypeSchema = z.enum(ALLOWED_IMAGE_MIME_TYPES);

export const UploadKindSchema = z.enum(['clothes', 'photos']);
export type UploadKind = z.infer<typeof UploadKindSchema>;

export const IdParamSchema = z.string().trim().min(1, 'ID is required').max(64);

export const RequestUploadUrlSchema = z
  .object({
    contentType: AllowedImageMimeTypeSchema,
    size: z
      .number()
      .int()
      .positive('File size must be greater than 0')
      .max(MAX_IMAGE_SIZE_BYTES, 'File size must not exceed 10 MB'),
  })
  .strict();
export type RequestUploadUrlInput = z.infer<typeof RequestUploadUrlSchema>;

export const UploadUrlResponseSchema = z.object({
  uploadUrl: z.string().url(),
  key: z.string().min(1),
});
export type UploadUrlResponse = z.infer<typeof UploadUrlResponseSchema>;

export const CreateClothingItemSchema = z
  .object({
    key: z.string().min(1, 'Storage key is required').max(512),
  })
  .strict();
export type CreateClothingItemInput = z.infer<typeof CreateClothingItemSchema>;

export const UpdateClothingItemSchema = z
  .object({
    category: ClothingCategorySchema.nullable().optional(),
    colors: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
    pattern: z.string().trim().min(1).max(100).nullable().optional(),
    seasons: z.array(SeasonSchema).max(4).optional(),
    tags: z.array(z.string().trim().min(1).max(50)).max(30).optional(),
  })
  .strict();
export type UpdateClothingItemInput = z.infer<typeof UpdateClothingItemSchema>;

export const ListWardrobeQuerySchema = z
  .object({
    category: ClothingCategorySchema.optional(),
    cursor: z.string().min(1).max(64).optional(),
    limit: z.coerce
      .number()
      .int()
      .positive()
      .max(MAX_WARDROBE_LIMIT)
      .default(DEFAULT_WARDROBE_LIMIT),
  })
  .strict();
export type ListWardrobeQuery = z.infer<typeof ListWardrobeQuerySchema>;

export const UserDtoSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  image: z.string().nullable(),
  createdAt: z.string(),
});
export type UserDto = z.infer<typeof UserDtoSchema>;

export const ClothingItemDtoSchema = z.object({
  id: z.string(),
  imageUrl: z.string().url(),
  cutoutUrl: z.string().url().nullable(),
  category: ClothingCategorySchema.nullable(),
  colors: z.array(z.string()),
  pattern: z.string().nullable(),
  seasons: z.array(SeasonSchema),
  tags: z.array(z.string()),
  status: ProcessingStatusSchema,
  timesWorn: z.number().int(),
  lastWornAt: z.string().nullable(),
  createdAt: z.string(),
});
export type ClothingItemDto = z.infer<typeof ClothingItemDtoSchema>;

export const PaginatedWardrobeResponseSchema = z.object({
  items: z.array(ClothingItemDtoSchema),
  nextCursor: z.string().nullable(),
});
export type PaginatedWardrobeResponse = z.infer<typeof PaginatedWardrobeResponseSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'error']),
  db: z.enum(['connected', 'disconnected']),
  timestamp: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export interface ApiErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
  timestamp: string;
  path: string;
}
