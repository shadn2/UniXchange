import { z } from 'zod';

export const createListingSchema = z.object({
  title: z.string()
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Title must not exceed 100 characters'),
  
  description: z.string()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must not exceed 2000 characters'),
  
  price: z.number()
    .min(0, 'Price must be at least 0')
    .max(999999.99, 'Price must not exceed 999999.99'),
  
  condition: z.enum(['NEW', 'LIKE_NEW', 'USED', 'WORN']),
  
  categoryId: z.string()
    .uuid('Invalid category ID'),
  
  images: z.array(z.string().url('Invalid image URL'))
    .min(1, 'At least one image is required')
    .max(10, 'Maximum 10 images allowed'),
  
  campusLocation: z.string()
    .min(2, 'Campus location must be at least 2 characters')
    .max(100, 'Campus location must not exceed 100 characters')
    .optional(),
});

export const updateListingSchema = z.object({
  title: z.string()
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Title must not exceed 100 characters')
    .optional(),
  
  description: z.string()
    .min(10, 'Description must be at least 10 characters')
    .max(2000, 'Description must not exceed 2000 characters')
    .optional(),
  
  price: z.number()
    .min(0, 'Price must be at least 0')
    .max(999999.99, 'Price must not exceed 999999.99')
    .optional(),
  
  condition: z.enum(['NEW', 'LIKE_NEW', 'USED', 'WORN'])
    .optional(),
  
  categoryId: z.string()
    .uuid('Invalid category ID')
    .optional(),
  
  images: z.array(z.string().url('Invalid image URL'))
    .min(1, 'At least one image is required')
    .max(10, 'Maximum 10 images allowed')
    .optional(),
  
  campusLocation: z.string()
    .min(2, 'Campus location must be at least 2 characters')
    .max(100, 'Campus location must not exceed 100 characters')
    .optional()
    .nullable(),
  
  status: z.enum(['ACTIVE', 'RESERVED', 'SOLD', 'CLOSED'])
    .optional(),
});

export const listingQuerySchema = z.object({
  page: z.string()
    .optional()
    .default('1')
    .refine(val => /^\d+$/.test(val), 'Page must be a number')
    .transform(Number)
    .refine(val => val > 0, 'Page must be greater than 0'),
  
  limit: z.string()
    .optional()
    .default('20')
    .refine(val => /^\d+$/.test(val), 'Limit must be a number')
    .transform(Number)
    .refine(val => val > 0 && val <= 100, 'Limit must be between 1 and 100'),
  
  categoryId: z.string()
    .uuid('Invalid category ID')
    .optional(),
  
  minPrice: z.string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Invalid price format')
    .transform(Number)
    .optional(),
  
  maxPrice: z.string()
    .regex(/^\d+(\.\d{1,2})?$/, 'Invalid price format')
    .transform(Number)
    .optional(),
  
  condition: z.enum(['NEW', 'LIKE_NEW', 'USED', 'WORN'])
    .optional(),
  
  status: z.enum(['ACTIVE', 'RESERVED', 'SOLD', 'CLOSED'])
    .optional(),
  
  search: z.string()
    .max(100, 'Search query too long')
    .optional(),
  
  sellerId: z.string()
    .uuid('Invalid seller ID')
    .optional(),
});

export type CreateListingInput = z.infer<typeof createListingSchema>;
export type UpdateListingInput = z.infer<typeof updateListingSchema>;
export type ListingQueryInput = z.infer<typeof listingQuerySchema>;
