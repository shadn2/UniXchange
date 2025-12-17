import { z } from 'zod';

/**
 * Update profile validation schema
 */
export const updateProfileSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be less than 100 characters')
    .trim()
    .optional(),
  
  bio: z
    .string()
    .max(500, 'Bio must be less than 500 characters')
    .trim()
    .optional(),
  
  personality: z
    .string()
    .max(500, 'Personality description must be less than 500 characters')
    .trim()
    .optional(),
  
  profileImageUrl: z
    .string()
    .url('Invalid image URL')
    .optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
