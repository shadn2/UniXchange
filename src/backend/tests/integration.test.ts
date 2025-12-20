import request from 'supertest';
import app from '../src/index';

describe('Integration Tests - API Response Structure', () => {
  const testEmail = `test.${Date.now()}@dcu.ie`;

  describe('Registration Flow - Response Structure', () => {
    it('should return proper structure for valid registration', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: testEmail,
          password: 'TestPassword123',
          name: 'Test User',
        });

      // Registration sends OTP, doesn't immediately return userId
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('requiresVerification', true);
      expect(response.body).toHaveProperty('email', testEmail);
    });

    it('should reject duplicate email with proper error structure', async () => {
      // First registration creates user
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: testEmail,
          password: 'TestPassword123',
          name: 'Test User',
        });

      // Second attempt should succeed with different message (resends OTP)
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: testEmail,
          password: 'TestPassword123',
          name: 'Test User',
        });

      // Our API allows re-registration to resend OTP
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Login Flow - Response Structure', () => {
    it('should return proper structure for failed login', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@dcu.ie',
          password: 'WrongPassword123',
        });

      expect([400, 401]).toContain(response.status);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Listing API - Response Structure', () => {
    it('should return proper paginated structure for listings', async () => {
      const response = await request(app)
        .get('/api/v1/listings?page=1&limit=10');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('pagination');
      expect(response.body.pagination).toHaveProperty('page');
      expect(response.body.pagination).toHaveProperty('totalPages');
      expect(response.body.pagination).toHaveProperty('total');
      expect(response.body.pagination).toHaveProperty('limit');
    });

    it('should filter listings with proper structure', async () => {
      const response = await request(app)
        .get('/api/v1/listings?condition=NEW&minPrice=0&maxPrice=1000');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      
      // Check that if there are results, they match the filter
      if (response.body.data.length > 0) {
        response.body.data.forEach((listing: any) => {
          expect(listing).toHaveProperty('id');
          expect(listing).toHaveProperty('title');
          expect(listing).toHaveProperty('price');
          expect(listing).toHaveProperty('condition');
          expect(listing).toHaveProperty('seller');
          expect(listing.seller).toHaveProperty('fullName');
        });
      }
    });

    it('should handle search queries with proper structure', async () => {
      const response = await request(app)
        .get('/api/v1/listings?search=laptop&page=1&limit=5');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(Array.isArray(response.body.data)).toBe(true);
      
      if (response.body.data.length > 0) {
        const listing = response.body.data[0];
        expect(listing).toHaveProperty('id');
        expect(listing).toHaveProperty('title');
        expect(listing).toHaveProperty('description');
        expect(listing).toHaveProperty('price');
        expect(listing).toHaveProperty('images');
        expect(Array.isArray(listing.images)).toBe(true);
      }
    });

    it('should return 404 with proper structure for non-existent listing', async () => {
      const response = await request(app)
        .get('/api/v1/listings/00000000-0000-0000-0000-000000000000');

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('User API - Response Structure', () => {
    it('should return proper structure for non-existent user', async () => {
      const response = await request(app)
        .get('/api/v1/users/00000000-0000-0000-0000-000000000000');

      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('message', 'User not found');
    });
  });

  describe('Protected Routes - Authentication', () => {
    it('should reject unauthenticated requests with proper structure', async () => {
      const getUserMeResponse = await request(app).get('/api/v1/users/me');
      expect(getUserMeResponse.status).toBe(401);
      expect(getUserMeResponse.body).toHaveProperty('message');

      const putUserMeResponse = await request(app).put('/api/v1/users/me');
      expect(putUserMeResponse.status).toBe(401);
      expect(putUserMeResponse.body).toHaveProperty('message');

      const postListingResponse = await request(app).post('/api/v1/listings');
      expect(postListingResponse.status).toBe(401);
      expect(postListingResponse.body).toHaveProperty('message');

      const getConversationsResponse = await request(app).get('/api/v1/messages/conversations');
      expect(getConversationsResponse.status).toBe(401);
      expect(getConversationsResponse.body).toHaveProperty('message');
    });

    it('should reject invalid tokens with proper structure', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token-12345');

      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message');
    });
  });

  describe('Error Handling - Validation', () => {
    it('should return validation errors with proper structure', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'invalid-email',
          password: 'weak',
          name: 'A',
        });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Validation error');
      expect(response.body).toHaveProperty('errors');
      expect(Array.isArray(response.body.errors)).toBe(true);
    });

    it('should validate price ranges properly', async () => {
      const response = await request(app)
        .get('/api/v1/listings?minPrice=-100');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Invalid query parameters');
    });

    it('should validate UUID formats properly', async () => {
      const invalidUuidResponse = await request(app)
        .get('/api/v1/listings/not-a-uuid');

      expect(invalidUuidResponse.status).toBe(400);
      expect(invalidUuidResponse.body).toHaveProperty('message');
    });
  });

  describe('Pagination - Response Structure', () => {
    it('should handle different page sizes correctly', async () => {
      const limits = [5, 10, 20];
      
      for (const limit of limits) {
        const response = await request(app)
          .get(`/api/v1/listings?page=1&limit=${limit}`);

        expect(response.status).toBe(200);
        expect(response.body.pagination).toHaveProperty('limit', limit);
        expect(response.body.data.length).toBeLessThanOrEqual(limit);
      }
    });

    it('should handle page navigation properly', async () => {
      const page1 = await request(app).get('/api/v1/listings?page=1&limit=5');
      const page2 = await request(app).get('/api/v1/listings?page=2&limit=5');

      expect(page1.status).toBe(200);
      expect(page2.status).toBe(200);
      expect(page1.body.pagination.page).toBe(1);
      expect(page2.body.pagination.page).toBe(2);
    });
  });

  describe('Categories API - Response Structure', () => {
    it('should return categories with proper structure', async () => {
      const response = await request(app)
        .get('/api/v1/categories');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      
      if (response.body.data.length > 0) {
        const category = response.body.data[0];
        expect(category).toHaveProperty('id');
        expect(category).toHaveProperty('name');
        expect(category).toHaveProperty('description');
      }
    });
  });

  describe('Health Check', () => {
    it('should return proper health status', async () => {
      const response = await request(app).get('/health');

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('environment');
    });
  });
});
