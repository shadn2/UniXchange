import { Router } from 'express';
import {
  createReservation,
  getReservationByChatId,
  acceptReservation,
  declineReservation,
  markComplete,
  cancelReservation,
  getUserReservations,
} from '../controllers/reservation.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Create a reservation request (buyer)
router.post('/', createReservation);

// Get user's reservations
router.get('/my', getUserReservations);

// Get reservation by chat ID
router.get('/chat/:chatId', getReservationByChatId);

// Accept reservation (seller)
router.patch('/:id/accept', acceptReservation);

// Decline reservation (seller)
router.patch('/:id/decline', declineReservation);

// Mark reservation as complete (either party)
router.patch('/:id/complete', markComplete);

// Cancel reservation (either party)
router.patch('/:id/cancel', cancelReservation);

export default router;
