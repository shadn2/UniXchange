import { Router } from 'express';
import { listingController } from '../controllers';
import { authenticate } from '../middleware';

const router = Router();

/**
 * Protected routes (require authentication) - Must come BEFORE /:id route
 */
// Get current user's listings
router.get('/me/listings', authenticate, listingController.getMyListings);

// Create a new listing
router.post('/', authenticate, listingController.createListing);

/**
 * Public routes
 */
// Get all listings (with filters and pagination)
router.get('/', listingController.getAllListings);

// Get single listing by ID
router.get('/:id', listingController.getListingById);

/**
 * Protected routes for specific listing operations
 */
// Update a listing
router.put('/:id', authenticate, listingController.updateListing);

// Delete a listing
router.delete('/:id', authenticate, listingController.deleteListing);

// Upload images to a listing (accepts JSON with base64 images)
router.post('/:id/images', authenticate, listingController.uploadListingImages);

// Delete an image from a listing
router.delete('/:id/images', authenticate, listingController.deleteListingImage);

export default router;

