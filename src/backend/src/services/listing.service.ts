import { PrismaClient, Prisma } from '../generated/prisma/client';
import { CreateListingInput, UpdateListingInput, ListingQueryInput } from '../validators';
import imageProcessingService from './image-processing.service';

const prisma = new PrismaClient();

export class ListingService {
  /**
   * Get all listings with pagination and filters
   */
  async getAllListings(query: ListingQueryInput) {
    const {
      page = 1,
      limit = 20,
      categoryId,
      minPrice,
      maxPrice,
      condition,
      status = 'ACTIVE',
      search,
      sellerId,
    } = query;

    const skip = (page - 1) * limit;

    // Build where clause
    const where: Prisma.ListingWhereInput = {
      status,
      ...(categoryId && { categoryId }),
      ...(condition && { condition }),
      ...(sellerId && { sellerId }),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? {
            price: {
              ...(minPrice !== undefined && { gte: minPrice }),
              ...(maxPrice !== undefined && { lte: maxPrice }),
            },
          }
        : {}),
      ...(search && {
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { description: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };

    const [listings, total] = await Promise.all([
      prisma.listing.findMany({
        where,
        skip,
        take: limit,
        include: {
          seller: {
            select: {
              id: true,
              fullName: true,
              profileImageUrl: true,
              reputationScore: true,
            },
          },
          category: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      }),
      prisma.listing.count({ where }),
    ]);

    return {
      listings,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get a single listing by ID
   */
  async getListingById(id: string) {
    const listing = await prisma.listing.findUnique({
      where: { id },
      include: {
        seller: {
          select: {
            id: true,
            fullName: true,
            email: true,
            profileImageUrl: true,
            reputationScore: true,
            bio: true,
            personality: true,
            createdAt: true,
          },
        },
        category: true,
      },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    return listing;
  }

  /**
   * Create a new listing
   */
  async createListing(data: CreateListingInput, sellerId: string) {
    // Verify category exists
    const category = await prisma.category.findUnique({
      where: { id: data.categoryId },
    });

    if (!category) {
      throw new Error('Category not found');
    }

    // Process images if provided
    let processedImages = data.images;
    if (data.images && data.images.length > 0) {
      processedImages = await this.processListingImages(data.images);
    }

    const listing = await prisma.listing.create({
      data: {
        ...data,
        images: processedImages,
        sellerId,
      },
      include: {
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
            reputationScore: true,
          },
        },
        category: true,
      },
    });

    return listing;
  }

  /**
   * Process listing images - strips EXIF, resizes, generates thumbnails
   */
  private async processListingImages(images: string[]): Promise<string[]> {
    const processedUrls: string[] = [];

    for (const imageUrl of images) {
      try {
        // Only process base64 images
        if (imageUrl.startsWith('data:image/')) {
          const processed = await imageProcessingService.processBase64Image(imageUrl, 'listing');
          // Store the medium size as the main image (good balance of quality and size)
          const mediumImage = processed.sizes['medium'];
          if (mediumImage) {
            const base64Image = `data:image/${processed.format};base64,${mediumImage.buffer.toString('base64')}`;
            processedUrls.push(base64Image);
          } else {
            // Fallback to original if medium not available
            processedUrls.push(imageUrl);
          }
        } else {
          // Keep URL-based images as-is (already hosted)
          processedUrls.push(imageUrl);
        }
      } catch (error) {
        console.error('Error processing image:', error);
        // Skip invalid images
      }
    }

    return processedUrls;
  }

  /**
   * Update a listing
   */
  async updateListing(id: string, data: UpdateListingInput, userId: string) {
    // Check if listing exists and user is the seller
    const listing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.sellerId !== userId) {
      throw new Error('Unauthorized to update this listing');
    }

    // If categoryId is being updated, verify it exists
    if (data.categoryId) {
      const category = await prisma.category.findUnique({
        where: { id: data.categoryId },
      });

      if (!category) {
        throw new Error('Category not found');
      }
    }

    // Process images if provided
    let updateData = { ...data };
    if (data.images && data.images.length > 0) {
      updateData.images = await this.processListingImages(data.images);
    }

    const updatedListing = await prisma.listing.update({
      where: { id },
      data: updateData,
      include: {
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
            reputationScore: true,
          },
        },
        category: true,
      },
    });

    return updatedListing;
  }

  /**
   * Delete a listing
   */
  async deleteListing(id: string, userId: string) {
    // Check if listing exists and user is the seller
    const listing = await prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.sellerId !== userId) {
      throw new Error('Unauthorized to delete this listing');
    }

    await prisma.listing.delete({
      where: { id },
    });

    return { message: 'Listing deleted successfully' };
  }

  /**
   * Get listings by seller
   */
  async getListingsBySeller(sellerId: string) {
    const listings = await prisma.listing.findMany({
      where: { sellerId },
      include: {
        category: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return listings;
  }

  /**
   * Add images to a listing
   */
  async addImagesToListing(listingId: string, userId: string, imageUrls: string[]) {
    // Check if listing exists and user is the seller
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.sellerId !== userId) {
      throw new Error('Unauthorized to modify this listing');
    }

    // Append new images to existing images
    const updatedListing = await prisma.listing.update({
      where: { id: listingId },
      data: {
        images: {
          push: imageUrls,
        },
      },
      include: {
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
            reputationScore: true,
          },
        },
        category: true,
      },
    });

    return updatedListing;
  }

  /**
   * Remove an image from a listing
   */
  async removeImageFromListing(listingId: string, userId: string, imageUrl: string) {
    // Check if listing exists and user is the seller
    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new Error('Listing not found');
    }

    if (listing.sellerId !== userId) {
      throw new Error('Unauthorized to modify this listing');
    }

    // Check if image exists in listing
    if (!listing.images.includes(imageUrl)) {
      throw new Error('Image not found in listing');
    }

    // Remove image from array
    const updatedImages = listing.images.filter(img => img !== imageUrl);

    const updatedListing = await prisma.listing.update({
      where: { id: listingId },
      data: {
        images: updatedImages,
      },
      include: {
        seller: {
          select: {
            id: true,
            fullName: true,
            profileImageUrl: true,
            reputationScore: true,
          },
        },
        category: true,
      },
    });

    return updatedListing;
  }
}

export const listingService = new ListingService();
