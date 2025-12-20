import { v2 as cloudinary } from 'cloudinary';
import type { UploadApiResponse } from 'cloudinary';

// Flag to track if cloudinary is configured
let isConfigured = false;

// Configure Cloudinary lazily (after env vars are loaded)
const ensureConfigured = () => {
  if (!isConfigured) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    isConfigured = true;
    console.log('Cloudinary configured with cloud:', process.env.CLOUDINARY_CLOUD_NAME);
  }
};

export interface UploadResult {
  url: string;
  publicId: string;
}

/**
 * Upload an image to Cloudinary
 * @param buffer - Image file buffer
 * @param folder - Cloudinary folder (e.g., 'listings', 'profiles')
 * @returns Upload result with URL and public ID
 */
export const uploadImage = (
  buffer: Buffer,
  folder: string = 'listings'
): Promise<UploadResult> => {
  ensureConfigured();
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: `unixchange/${folder}`,
        resource_type: 'image',
        transformation: [
          { width: 1200, height: 1200, crop: 'limit' }, // Max dimensions
          { quality: 'auto:good' }, // Auto quality optimization
          { fetch_format: 'auto' }, // Auto format (WebP when supported)
        ],
      },
      (error, result) => {
        if (error || !result) {
          reject(error || new Error('Upload failed'));
        } else {
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        }
      }
    );

    uploadStream.end(buffer);
  });
};

/**
 * Delete an image from Cloudinary
 * @param publicId - The Cloudinary public ID
 */
export const deleteImage = async (publicId: string): Promise<void> => {
  ensureConfigured();
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error('Error deleting image from Cloudinary:', error);
    throw error;
  }
};

/**
 * Extract Cloudinary public ID from URL
 * @param url - The Cloudinary URL
 * @returns Public ID or null if not a valid Cloudinary URL
 */
export const extractPublicId = (url: string): string | null => {
  try {
    // Example URL: https://res.cloudinary.com/dhja5em4u/image/upload/v1234567890/unixchange/listings/abc123.jpg
    const match = url.match(/\/unixchange\/[^/]+\/[^.]+/);
    if (match) {
      return match[0].substring(1); // Remove leading slash
    }
    return null;
  } catch {
    return null;
  }
};

/**
 * Validate image file
 * @param buffer - File buffer
 * @param mimetype - File MIME type
 * @throws Error if validation fails
 */
export const validateImage = (buffer: Buffer, mimetype: string): void => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  
  if (!allowedTypes.includes(mimetype)) {
    throw new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.');
  }

  const maxSize = 10 * 1024 * 1024; // 10MB
  if (buffer.length > maxSize) {
    throw new Error('File too large. Maximum size is 10MB.');
  }
};
