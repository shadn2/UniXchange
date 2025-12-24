import { Router } from 'express';
import meetingLocationController from '../controllers/meeting-location.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

// Public route - Get all active meeting locations (for users to select)
router.get('/', meetingLocationController.getActiveMeetingLocations);

// Admin routes - Full CRUD
router.get('/all', authenticate, requireAdmin, meetingLocationController.getAllMeetingLocations);
router.get('/:id', authenticate, requireAdmin, meetingLocationController.getMeetingLocationById);
router.post('/', authenticate, requireAdmin, meetingLocationController.createMeetingLocation);
router.put('/:id', authenticate, requireAdmin, meetingLocationController.updateMeetingLocation);
router.delete('/:id', authenticate, requireAdmin, meetingLocationController.deleteMeetingLocation);
router.patch('/reorder', authenticate, requireAdmin, meetingLocationController.reorderMeetingLocations);

export default router;
