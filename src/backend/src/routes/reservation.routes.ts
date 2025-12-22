import { Router } from 'express';
import {
  createReservation,
  getReservationByChatId,
  acceptReservation,
  declineReservation,
  markComplete,
  cancelReservation,
  getUserReservations,
  getUpcomingReservations,
  updateMeetingDetails,
} from '../controllers/reservation.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authenticate);

// Create a reservation request (buyer)
router.post('/', createReservation);

// Get user's reservations
router.get('/my', getUserReservations);

// Get upcoming reservations with countdown
router.get('/upcoming', getUpcomingReservations);

// Get reservation by chat ID
router.get('/chat/:chatId', getReservationByChatId);

// Accept reservation (seller)
router.patch('/:id/accept', acceptReservation);

// Decline reservation (seller)
router.patch('/:id/decline', declineReservation);

// Mark reservation as complete (either party)
router.patch('/:id/complete', markComplete);

// Update meeting details (either party, only for accepted reservations)
router.patch('/:id/meeting', updateMeetingDetails);

// Cancel reservation (either party)
router.patch('/:id/cancel', cancelReservation);

export default router;
