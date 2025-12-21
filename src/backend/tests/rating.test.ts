import request from 'supertest';
import express from 'express';
import ratingRoutes from '../src/routes/rating.routes';
import { authenticate } from '../src/middleware/auth.middleware';

// Mock dependencies
jest.mock('../src/services/rating.service');
jest.mock('../src/middleware/auth.middleware');

const app = express();
app.use(express.json());
app.use('/api/v1/ratings', ratingRoutes);

// Mock authenticated user
const mockUser = {
  id: 'user-123',
  email: 'test@mail.dcu.ie',
};

(authenticate as jest.Mock).mockImplementation((req, res, next) => {
  req.user = mockUser;
  next();
});

describe('Rating API', () => {
  describe('POST /api/v1/ratings', () => {
    it('should create a rating', async () => {
      const mockRating = {
        id: 'rating-123',
        reservationId: 'reservation-123',
        raterId: 'user-123',
        ratedUserId: 'user-456',
        score: 5,
        comment: 'Great transaction!',
        createdAt: new Date().toISOString(),
      };

      const ratingService = require('../src/services/rating.service').default;
      ratingService.createRating = jest.fn().mockResolvedValue(mockRating);

      const response = await request(app)
        .post('/api/v1/ratings')
        .send({
          reservationId: 'reservation-123',
          ratedUserId: 'user-456',
          score: 5,
          comment: 'Great transaction!',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.score).toBe(5);
    });

    it('should return 400 if score is missing', async () => {
      const response = await request(app)
        .post('/api/v1/ratings')
        .send({
          reservationId: 'reservation-123',
          ratedUserId: 'user-456',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for invalid score', async () => {
      const ratingService = require('../src/services/rating.service').default;
      ratingService.createRating = jest.fn().mockRejectedValue(
        new Error('Rating score must be between 1 and 5')
      );

      const response = await request(app)
        .post('/api/v1/ratings')
        .send({
          reservationId: 'reservation-123',
          ratedUserId: 'user-456',
          score: 6,
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/v1/ratings/user/:userId', () => {
    it('should get user ratings with stats', async () => {
      const mockData = {
        ratings: [
          {
            id: 'rating-1',
            score: 5,
            comment: 'Great!',
            createdAt: new Date().toISOString(),
          },
        ],
        stats: {
          averageRating: 4.5,
          totalRatings: 10,
          distribution: { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4 },
        },
      };

      const ratingService = require('../src/services/rating.service').default;
      ratingService.getUserRatings = jest.fn().mockResolvedValue(mockData.ratings);
      ratingService.getUserRatingStats = jest.fn().mockResolvedValue(mockData.stats);

      const response = await request(app)
        .get('/api/v1/ratings/user/user-456');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.stats.averageRating).toBe(4.5);
    });
  });

  describe('GET /api/v1/ratings/user/:userId/stats', () => {
    it('should get rating stats for a user', async () => {
      const mockStats = {
        averageRating: 4.5,
        totalRatings: 10,
        distribution: { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4 },
      };

      const ratingService = require('../src/services/rating.service').default;
      ratingService.getUserRatingStats = jest.fn().mockResolvedValue(mockStats);

      const response = await request(app)
        .get('/api/v1/ratings/user/user-456/stats');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.totalRatings).toBe(10);
    });
  });

  describe('GET /api/v1/ratings/reservation/:reservationId/can-rate', () => {
    it('should check if user can rate reservation', async () => {
      const ratingService = require('../src/services/rating.service').default;
      ratingService.canUserRateReservation = jest.fn().mockResolvedValue(true);

      const response = await request(app)
        .get('/api/v1/ratings/reservation/reservation-123/can-rate');

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.canRate).toBe(true);
    });

    it('should return false if user cannot rate', async () => {
      const ratingService = require('../src/services/rating.service').default;
      ratingService.canUserRateReservation = jest.fn().mockResolvedValue(false);

      const response = await request(app)
        .get('/api/v1/ratings/reservation/reservation-123/can-rate');

      expect(response.status).toBe(200);
      expect(response.body.data.canRate).toBe(false);
    });
  });
});
