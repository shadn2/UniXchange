import { Router } from 'express';
import adminController from '../controllers/admin.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireModerator, requireAdmin } from '../middleware/admin.middleware';

const router = Router();

// Public route - Admin login (no auth required)
router.post('/login', adminController.login);

// Protected routes - require authentication and moderator/admin role
router.get('/me', authenticate, requireModerator, adminController.getMe);

// Admin management routes (admin only)
router.get('/admins', authenticate, requireAdmin, adminController.getAdmins);
router.post('/admins', authenticate, requireAdmin, adminController.createAdmin);
router.patch('/admins/:userId/role', authenticate, requireAdmin, adminController.updateUserRole);
router.delete('/admins/:userId', authenticate, requireAdmin, adminController.deleteAdmin);

// User management routes
router.get('/users', authenticate, requireModerator, adminController.getUsers);
router.get('/users/search', authenticate, requireModerator, adminController.searchUsers);
router.get('/users/:userId', authenticate, requireModerator, adminController.getUserById);

// Listing management routes
router.get('/listings', authenticate, requireModerator, adminController.getListings);
router.patch('/listings/:listingId', authenticate, requireModerator, adminController.updateListing);
router.delete('/listings/:listingId', authenticate, requireModerator, adminController.deleteListing);

// Statistics and analytics routes
router.get('/stats/dashboard', authenticate, requireModerator, adminController.getDashboardStats);
router.get('/stats/analytics', authenticate, requireModerator, adminController.getAnalytics);
router.get('/stats/export', authenticate, requireAdmin, adminController.exportMetrics);

// Moderation actions history
router.get('/moderation/actions', authenticate, requireModerator, adminController.getModerationActions);

// Settings routes
router.put('/settings', authenticate, requireModerator, adminController.updateSettings);
router.put('/settings/password', authenticate, requireModerator, adminController.changePassword);

// Data retention routes (admin only)
router.get('/retention', authenticate, requireAdmin, adminController.getRetentionSummary);
router.post('/retention/cleanup', authenticate, requireAdmin, adminController.triggerCleanup);

export default router;
