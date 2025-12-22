import sharp from 'sharp';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';

/**
 * Image Processing Service
 * Handles image resizing, thumbnail generation, and EXIF metadata stripping
 */
class ImageProcessingService {
  // Image size configurations
  private readonly sizes = {
    thumbnail: { width: 150, height: 150 },
    small: { width: 320, height: 320 },
    medium: { width: 640, height: 640 },
    large: { width: 1200, height: 1200 },
    original: { maxWidth: 2000, maxHeight: 2000 },
  };

  // Allowed MIME types
  private readonly allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
  ];

  // Maximum file size (10MB)
  private readonly maxFileSize = 10 * 1024 * 1024;

  /**
   * Process an uploaded image
   * - Validates type and size
   * - Strips EXIF metadata
   * - Generates multiple sizes
   * - Returns processed image buffers
   */
  async processImage(
    input: Buffer | string,
    originalFilename: string
  ): Promise<ProcessedImage> {
    // Load image with sharp
    let image = sharp(input);
    const metadata = await image.metadata();

    // Validate image
    this.validateImage(metadata, input);

    // Generate unique ID for this image
    const imageId = crypto.randomBytes(16).toString('hex');
    const ext = this.getOutputExtension(metadata.format);

    // Process to different sizes
    const processed: ProcessedImage = {
      id: imageId,
      originalName: originalFilename,
      format: ext.slice(1), // Remove the dot
      sizes: {},
    };

    // Process each size variant
    for (const [sizeName, dimensions] of Object.entries(this.sizes)) {
      const { width, height, maxWidth, maxHeight } = dimensions as any;
      
      // Reset sharp instance for each size
      image = sharp(input);

      // Strip EXIF metadata by rotating based on EXIF then removing all metadata
      image = image.rotate(); // Auto-rotate based on EXIF
      
      // Resize based on size type
      if (sizeName === 'original') {
        // For original, only resize if exceeds max dimensions
        if (metadata.width! > maxWidth || metadata.height! > maxHeight) {
          image = image.resize(maxWidth, maxHeight, {
            fit: 'inside',
            withoutEnlargement: true,
          });
        }
      } else if (sizeName === 'thumbnail') {
        // Thumbnail uses cover mode for consistent squares
        image = image.resize(width, height, {
          fit: 'cover',
          position: 'centre',
        });
      } else {
        // Other sizes maintain aspect ratio
        image = image.resize(width, height, {
          fit: 'inside',
          withoutEnlargement: true,
        });
      }

      // Convert to target format and strip metadata
      const buffer = await this.convertAndStripMetadata(image, ext);
      
      processed.sizes[sizeName] = {
        buffer,
        width: (await sharp(buffer).metadata()).width!,
        height: (await sharp(buffer).metadata()).height!,
        size: buffer.length,
        filename: `${imageId}_${sizeName}${ext}`,
      };
    }

    return processed;
  }

  /**
   * Process a single image to a specific size
   */
  async processToSize(
    input: Buffer | string,
    sizeName: keyof typeof this.sizes
  ): Promise<Buffer> {
    const dimensions = this.sizes[sizeName];
    let image = sharp(input);
    
    // Auto-rotate and strip EXIF
    image = image.rotate();

    const { width, height, maxWidth, maxHeight } = dimensions as any;

    if (sizeName === 'original') {
      const metadata = await sharp(input).metadata();
      if (metadata.width! > maxWidth || metadata.height! > maxHeight) {
        image = image.resize(maxWidth, maxHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        });
      }
    } else if (sizeName === 'thumbnail') {
      image = image.resize(width, height, {
        fit: 'cover',
        position: 'centre',
      });
    } else {
      image = image.resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true,
      });
    }

    const metadata = await sharp(input).metadata();
    return this.convertAndStripMetadata(image, this.getOutputExtension(metadata.format));
  }

  /**
   * Generate thumbnail from image
   */
  async generateThumbnail(input: Buffer | string): Promise<Buffer> {
    return this.processToSize(input, 'thumbnail');
  }

  /**
   * Strip EXIF metadata from image
   */
  async stripMetadata(input: Buffer | string): Promise<Buffer> {
    const metadata = await sharp(input).metadata();
    const image = sharp(input).rotate(); // Auto-rotate before stripping
    return this.convertAndStripMetadata(image, this.getOutputExtension(metadata.format));
  }

  /**
   * Get image metadata (without sensitive EXIF data)
   */
  async getMetadata(input: Buffer | string): Promise<SafeImageMetadata> {
    const metadata = await sharp(input).metadata();
    return {
      width: metadata.width!,
      height: metadata.height!,
      format: metadata.format!,
      size: metadata.size,
      hasAlpha: metadata.hasAlpha || false,
    };
  }

  /**
   * Validate image file
   */
  async validateImageFile(input: Buffer | string): Promise<ValidationResult> {
    try {
      const image = sharp(input);
      const metadata = await image.metadata();
      
      const errors: string[] = [];
      
      // Check format
      const mimeType = this.formatToMimeType(metadata.format);
      if (!this.allowedTypes.includes(mimeType)) {
        errors.push(`Invalid image format: ${metadata.format}. Allowed: JPEG, PNG, WebP, GIF`);
      }

      // Check dimensions
      if (metadata.width! < 100 || metadata.height! < 100) {
        errors.push('Image too small. Minimum dimensions: 100x100 pixels');
      }

      if (metadata.width! > 10000 || metadata.height! > 10000) {
        errors.push('Image too large. Maximum dimensions: 10000x10000 pixels');
      }

      // Check file size (if buffer)
      if (Buffer.isBuffer(input) && input.length > this.maxFileSize) {
        errors.push(`File too large. Maximum size: ${this.maxFileSize / 1024 / 1024}MB`);
      }

      return {
        valid: errors.length === 0,
        errors,
        metadata: {
          width: metadata.width!,
          height: metadata.height!,
          format: metadata.format!,
        },
      };
    } catch (error) {
      return {
        valid: false,
        errors: ['Invalid or corrupted image file'],
        metadata: null,
      };
    }
  }

  /**
   * Process base64 image string
   */
  async processBase64Image(
    base64String: string,
    filename: string = 'image'
  ): Promise<ProcessedImage> {
    // Remove data URL prefix if present
    const base64Data = base64String.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    return this.processImage(buffer, filename);
  }

  /**
   * Convert processed image to base64 URLs
   */
  processedImageToBase64(processed: ProcessedImage): ProcessedImageBase64 {
    const result: ProcessedImageBase64 = {
      id: processed.id,
      originalName: processed.originalName,
      format: processed.format,
      sizes: {},
    };

    for (const [sizeName, sizeData] of Object.entries(processed.sizes)) {
      result.sizes[sizeName] = {
        base64: `data:image/${processed.format};base64,${sizeData.buffer.toString('base64')}`,
        width: sizeData.width,
        height: sizeData.height,
        size: sizeData.size,
        filename: sizeData.filename,
      };
    }

    return result;
  }

  // Private helper methods

  private validateImage(metadata: sharp.Metadata, input: Buffer | string): void {
    // Check format
    const mimeType = this.formatToMimeType(metadata.format);
    if (!this.allowedTypes.includes(mimeType)) {
      throw new Error(`Invalid image format: ${metadata.format}. Allowed: JPEG, PNG, WebP, GIF`);
    }

    // Check dimensions
    if (!metadata.width || !metadata.height) {
      throw new Error('Unable to determine image dimensions');
    }

    if (metadata.width < 100 || metadata.height < 100) {
      throw new Error('Image too small. Minimum dimensions: 100x100 pixels');
    }

    if (metadata.width > 10000 || metadata.height > 10000) {
      throw new Error('Image too large. Maximum dimensions: 10000x10000 pixels');
    }

    // Check file size (if buffer)
    if (Buffer.isBuffer(input) && input.length > this.maxFileSize) {
      throw new Error(`File too large. Maximum size: ${this.maxFileSize / 1024 / 1024}MB`);
    }
  }

  private async convertAndStripMetadata(image: sharp.Sharp, ext: string): Promise<Buffer> {
    // Configure output format
    switch (ext) {
      case '.jpg':
      case '.jpeg':
        return image.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
      case '.png':
        return image.png({ compressionLevel: 8 }).toBuffer();
      case '.webp':
        return image.webp({ quality: 85 }).toBuffer();
      case '.gif':
        return image.gif().toBuffer();
      default:
        return image.jpeg({ quality: 85 }).toBuffer();
    }
  }

  private getOutputExtension(format: string | undefined): string {
    switch (format) {
      case 'jpeg':
      case 'jpg':
        return '.jpg';
      case 'png':
        return '.png';
      case 'webp':
        return '.webp';
      case 'gif':
        return '.gif';
      default:
        return '.jpg'; // Default to JPEG
    }
  }

  private formatToMimeType(format: string | undefined): string {
    switch (format) {
      case 'jpeg':
      case 'jpg':
        return 'image/jpeg';
      case 'png':
        return 'image/png';
      case 'webp':
        return 'image/webp';
      case 'gif':
        return 'image/gif';
      default:
        return 'application/octet-stream';
    }
  }
}

// Type definitions
export interface ProcessedImage {
  id: string;
  originalName: string;
  format: string;
  sizes: {
    [key: string]: {
      buffer: Buffer;
      width: number;
      height: number;
      size: number;
      filename: string;
    };
  };
}

export interface ProcessedImageBase64 {
  id: string;
  originalName: string;
  format: string;
  sizes: {
    [key: string]: {
      base64: string;
      width: number;
      height: number;
      size: number;
      filename: string;
    };
  };
}

export interface SafeImageMetadata {
  width: number;
  height: number;
  format: string;
  size?: number;
  hasAlpha: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  metadata: {
    width: number;
    height: number;
    format: string;
  } | null;
}

// Export singleton
export const imageProcessingService = new ImageProcessingService();
export default imageProcessingService;
