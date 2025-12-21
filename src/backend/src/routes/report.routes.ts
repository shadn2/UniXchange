import { Router } from 'express';
import reportController from '../controllers/report.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireModerator } from '../middleware/admin.middleware';
import { reportRateLimiter } from '../middleware/rateLimiter.middleware';

const router = Router();

// Public/authenticated user endpoints
router.post('/', authenticate, reportRateLimiter, reportController.createReport);
router.get('/my-reports', authenticate, reportController.getMyReports);

// Admin/moderator endpoints
router.get('/', authenticate, requireModerator, reportController.getReports);
router.get('/stats', authenticate, requireModerator, reportController.getStats);
router.get('/:id', authenticate, requireModerator, reportController.getReportById);
router.patch('/:id', authenticate, requireModerator, reportController.updateReport);

export default router;
