import { Request, Response } from 'express';
import { listingService } from '../services';
import {
  createListingSchema,
  updateListingSchema,
  listingQuerySchema,
} from '../validators';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Get all listings with pagination and filters
 * GET /api/v1/listings
 */
export async function getAllListings(req: Request, res: Response) {
  try {
    const query = listingQuerySchema.parse(req.query);
    const result = await listingService.getAllListings(query);

    res.json({
      success: true,
      data: result.listings,
      pagination: result.pagination,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        errors: error.errors,
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to fetch listings',
    });
  }
}

/**
 * Get a single listing by ID
 * GET /api/v1/listings/:id
 */
export async function getListingById(req: Request, res: Response) {
  try {
    const { id } = req.params;

    // Validate UUID format
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format',
      });
    }

    const listing = await listingService.getListingById(id);

    res.json({
      success: true,
      data: listing,
    });
  } catch (error: any) {
    if (error.message === 'Listing not found') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to fetch listing',
    });
  }
}

/**
 * Create a new listing
 * POST /api/v1/listings
 */
export async function createListing(req: Request, res: Response) {
  try {
    const validatedData = createListingSchema.parse(req.body);
    const sellerId = req.user!.id;

    const listing = await listingService.createListing(validatedData, sellerId);

    res.status(201).json({
      success: true,
      message: 'Listing created successfully',
      data: listing,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: error.errors,
      });
    }

    if (error.message === 'Category not found') {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create listing',
    });
  }
}

/**
 * Update a listing
 * PUT /api/v1/listings/:id
 */
export async function updateListing(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Validate UUID format
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format',
      });
    }

    const validatedData = updateListingSchema.parse(req.body);
    const listing = await listingService.updateListing(id, validatedData, userId);

    res.json({
      success: true,
      message: 'Listing updated successfully',
      data: listing,
    });
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: error.errors,
      });
    }

    if (error.message === 'Listing not found') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    if (error.message === 'Unauthorized to update this listing') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized to update this listing',
      });
    }

    if (error.message === 'Category not found') {
      return res.status(404).json({
        success: false,
        message: 'Category not found',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to update listing',
    });
  }
}

/**
 * Delete a listing
 * DELETE /api/v1/listings/:id
 */
export async function deleteListing(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const userId = req.user!.id;

    // Validate UUID format
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid listing ID format',
      });
    }

    const result = await listingService.deleteListing(id, userId);

    res.json({
      success: true,
      message: result.message,
    });
  } catch (error: any) {
    if (error.message === 'Listing not found') {
      return res.status(404).json({
        success: false,
        message: 'Listing not found',
      });
    }

    if (error.message === 'Unauthorized to delete this listing') {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized to delete this listing',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to delete listing',
    });
  }
}

/**
 * Get current user's listings
 * GET /api/v1/listings/me
 */
export async function getMyListings(req: Request, res: Response) {
  try {
    const sellerId = req.user!.id;
    const listings = await listingService.getListingsBySeller(sellerId);

    res.json({
      success: true,
      data: listings,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch your listings',
    });
  }
}
