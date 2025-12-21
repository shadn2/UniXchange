import { Router } from 'express';
import moderationController from '../controllers/moderation.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireModerator } from '../middleware/admin.middleware';

const router = Router();

// All moderation endpoints require moderator or admin access
router.post('/action', authenticate, requireModerator, moderationController.executeAction);
router.get('/users/:userId/history', authenticate, requireModerator, moderationController.getUserModerationHistory);
router.get('/stats', authenticate, requireModerator, moderationController.getStats);
router.get('/my-actions', authenticate, requireModerator, moderationController.getMyActions);

export default router;
