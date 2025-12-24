import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import listingRoutes from './listing.routes';
import categoryRoutes from './category.routes';
import messageRoutes from './message.routes';
import ratingRoutes from './rating.routes';
import reservationRoutes from './reservation.routes';
import reportRoutes from './report.routes';
import moderationRoutes from './moderation.routes';
import adminRoutes from './admin.routes';
import safetyRoutes from './safety.routes';
import meetingLocationRoutes from './meeting-location.routes';

const router = Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/listings', listingRoutes);
router.use('/categories', categoryRoutes);
router.use('/messages', messageRoutes);
router.use('/ratings', ratingRoutes);
router.use('/reservations', reservationRoutes);
router.use('/reports', reportRoutes);
router.use('/moderation', moderationRoutes);
router.use('/admin', adminRoutes);
router.use('/safety', safetyRoutes);
router.use('/meeting-locations', meetingLocationRoutes);

export default router;
