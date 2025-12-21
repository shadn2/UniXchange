import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import listingRoutes from './listing.routes';
import categoryRoutes from './category.routes';
import messageRoutes from './message.routes';
import ratingRoutes from './rating.routes';
import reservationRoutes from './reservation.routes';

const router = Router();

// Mount routes
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/listings', listingRoutes);
router.use('/categories', categoryRoutes);
router.use('/messages', messageRoutes);
router.use('/ratings', ratingRoutes);
router.use('/reservations', reservationRoutes);

export default router;
