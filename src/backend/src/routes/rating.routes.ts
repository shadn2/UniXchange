import { Router } from 'express';
import { authenticateToken } from '../middleware/auth.middleware';
import * as ratingController from '../controllers/rating.controller';

const router = Router();

// All rating routes require authentication
router.use(authenticateToken);

// Create a rating
router.post('/', ratingController.createRating);

// Get ratings for a specific user
router.get('/user/:userId', ratingController.getUserRatings);

// Get rating stats for a specific user
router.get('/user/:userId/stats', ratingController.getRatingStats);

// Check if current user can rate a reservation
router.get('/reservation/:reservationId/can-rate', ratingController.canRateReservation);

export default router;
