import { Router } from 'express';
import {
  getSafetyTips,
  getRandomSafetyTip,
  getSafetyNudge,
  getSafetyCategories,
} from '../controllers/safety.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// Public routes (no auth required for safety info)

// Get all safety tips (optionally filtered by context)
// GET /api/v1/safety/tips?context=meeting,payment&limit=5
router.get('/tips', getSafetyTips);

// Get a random safety tip
// GET /api/v1/safety/tips/random?category=meeting
router.get('/tips/random', getRandomSafetyTip);

// Get safety categories with counts
// GET /api/v1/safety/categories
router.get('/categories', getSafetyCategories);

// Protected routes (need auth for context-aware nudges)
router.use(authenticate);

// Get context-aware safety nudge for specific action
// GET /api/v1/safety/nudge/:action
// Actions: view_listing, start_chat, create_reservation, accept_reservation, 
//          before_meeting, complete_transaction, create_listing
router.get('/nudge/:action', getSafetyNudge);

export default router;
