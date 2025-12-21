import request from 'supertest';
import express from 'express';
import reservationRoutes from '../src/routes/reservation.routes';
import { authenticate } from '../src/middleware/auth.middleware';

// Mock dependencies
jest.mock('../src/services/reservation.service');
jest.mock('../src/middleware/auth.middleware');

const app = express();
app.use(express.json());
app.use('/api/v1/reservations', reservationRoutes);

// Mock authenticated user
const mockUser = {
  id: 'user-123',
  email: 'test@mail.dcu.ie',
};

(authenticate as jest.Mock).mockImplementation((req, res, next) => {
  req.user = mockUser;
  next();
});

describe('Reservation API', () => {
  describe('POST /api/v1/reservations', () => {
    it('should create a reservation request', async () => {
      const mockReservation = {
        id: 'reservation-123',
        chatId: 'chat-123',
        listingId: 'listing-123',
        buyerId: 'user-123',
        sellerId: 'user-456',
        offeredPrice: '50.00',
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      };

      const reservationService = require('../src/services/reservation.service').default;
      reservationService.createReservation = jest.fn().mockResolvedValue(mockReservation);

      const response = await request(app)
        .post('/api/v1/reservations')
        .send({
          chatId: 'chat-123',
          offeredPrice: 50.00,
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe('reservation-123');
    });

    it('should return 400 if chatId is missing', async () => {
      const response = await request(app)
        .post('/api/v1/reservations')
        .send({
          offeredPrice: 50.00,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/reservations/chat/:chatId', () => {
    it('should get reservation by chat ID', async () => {
      const mockReservation = {
        id: 'reservation-123',
        chatId: 'chat-123',
        status: 'ACCEPTED',
      };

      const reservationService = require('../src/services/reservation.service').default;
      reservationService.getReservationByChatId = jest.fn().mockResolvedValue(mockReservation);

      const response = await request(app)
        .get('/api/v1/reservations/chat/chat-123');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.chatId).toBe('chat-123');
    });
  });

  describe('PATCH /api/v1/reservations/:id/accept', () => {
    it('should accept a reservation', async () => {
      const mockReservation = {
        id: 'reservation-123',
        status: 'ACCEPTED',
      };

      const reservationService = require('../src/services/reservation.service').default;
      reservationService.acceptReservation = jest.fn().mockResolvedValue(mockReservation);

      const response = await request(app)
        .patch('/api/v1/reservations/reservation-123/accept')
        .send({
          meetingTime: new Date().toISOString(),
          meetingLocation: 'Library Main Entrance',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('ACCEPTED');
    });
  });

  describe('PATCH /api/v1/reservations/:id/complete', () => {
    it('should mark reservation as complete', async () => {
      const mockReservation = {
        id: 'reservation-123',
        status: 'COMPLETED',
      };

      const reservationService = require('../src/services/reservation.service').default;
      reservationService.markComplete = jest.fn().mockResolvedValue(mockReservation);

      const response = await request(app)
        .patch('/api/v1/reservations/reservation-123/complete');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('COMPLETED');
    });
  });

  describe('GET /api/v1/reservations/my', () => {
    it('should get user reservations', async () => {
      const mockReservations = [
        { id: 'res-1', status: 'PENDING' },
        { id: 'res-2', status: 'ACCEPTED' },
      ];

      const reservationService = require('../src/services/reservation.service').default;
      reservationService.getUserReservations = jest.fn().mockResolvedValue(mockReservations);

      const response = await request(app)
        .get('/api/v1/reservations/my');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveLength(2);
    });
  });
});
