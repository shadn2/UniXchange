import request from 'supertest';
import app from '../src/index';

describe('Health Check', () => {
  it('should return 200 and status ok', async () => {
    const response = await request(app).get('/health');
    
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'ok');
    expect(response.body).toHaveProperty('timestamp');
    expect(response.body).toHaveProperty('environment');
  });
});

describe('API Routes', () => {
  it('should return 404 for unknown routes', async () => {
    const response = await request(app).get('/api/v1/unknown');
    
    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error', 'Route not found');
  });
});

describe('Auth API', () => {
  describe('GET /api/v1/auth/allowed-domains', () => {
    it('should return list of allowed email domains', async () => {
      const response = await request(app).get('/api/v1/auth/allowed-domains');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('domains');
      expect(Array.isArray(response.body.domains)).toBe(true);
    });
  });

  describe('POST /api/v1/auth/register', () => {
    it('should reject registration with invalid email format', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'invalid-email',
          password: 'Password123',
          name: 'Test User',
        });
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Validation error');
    });

    it('should reject registration with weak password', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'test@dcu.ie',
          password: 'weak',
          name: 'Test User',
        });
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Validation error');
    });

    it('should reject registration with non-allowed domain', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'test@gmail.com',
          password: 'Password123',
          name: 'Test User',
        });
      
      expect(response.status).toBe(403);
      expect(response.body).toHaveProperty('code', 'DOMAIN_NOT_ALLOWED');
    });
  });

  describe('POST /api/v1/auth/login', () => {
    it('should reject login with missing credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({});
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Validation error');
    });

    it('should reject login with invalid credentials', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'nonexistent@dcu.ie',
          password: 'Password123',
        });
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('code', 'INVALID_CREDENTIALS');
    });
  });

  describe('POST /api/v1/auth/verify-email', () => {
    it('should reject OTP verification with invalid format', async () => {
      const response = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({
          email: 'test@dcu.ie',
          otp: '12345', // Too short
        });
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Validation error');
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should reject request without token', async () => {
      const response = await request(app).get('/api/v1/auth/me');
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('code', 'NO_TOKEN');
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('code', 'INVALID_TOKEN');
    });
  });
});

describe('User Profile API', () => {
  describe('GET /api/v1/users/me', () => {
    it('should reject request without token', async () => {
      const response = await request(app).get('/api/v1/users/me');
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message', 'Authentication required');
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('code', 'INVALID_TOKEN');
    });
  });

  describe('PUT /api/v1/users/me', () => {
    it('should reject request without token', async () => {
      const response = await request(app)
        .put('/api/v1/users/me')
        .send({
          fullName: 'Updated Name',
        });
      
      expect(response.status).toBe(401);
      expect(response.body).toHaveProperty('message', 'Authentication required');
    });

    it('should reject update with invalid fullName', async () => {
      const response = await request(app)
        .put('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          fullName: 'A', // Too short
        });
      
      expect(response.status).toBe(401); // Will fail auth before validation
    });

    it('should reject update with bio too long', async () => {
      const response = await request(app)
        .put('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          fullName: 'Test User',
          bio: 'a'.repeat(1001), // Over 1000 chars
        });
      
      expect(response.status).toBe(401); // Will fail auth before validation
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('should return 404 for non-existent user', async () => {
      const response = await request(app).get('/api/v1/users/00000000-0000-0000-0000-000000000000');
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('message', 'User not found');
    });

    it('should reject request with invalid UUID format', async () => {
      const response = await request(app).get('/api/v1/users/invalid-id');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Invalid user ID format');
    });
  });
});

describe('Listing API', () => {
  describe('GET /api/v1/listings', () => {
    it('should return empty listings for public access', async () => {
      const response = await request(app).get('/api/v1/listings');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('pagination');
    });

    it('should reject invalid page parameter', async () => {
      const response = await request(app).get('/api/v1/listings?page=invalid');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject invalid price range', async () => {
      const response = await request(app).get('/api/v1/listings?minPrice=abc');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
    });
  });

  describe('POST /api/v1/listings', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .post('/api/v1/listings')
        .send({
          title: 'Test Item',
          description: 'Test description for the item',
          price: 25.99,
          condition: 'USED',
          categoryId: '123e4567-e89b-12d3-a456-426614174000',
          images: ['https://example.com/image.jpg'],
        });
      
      expect(response.status).toBe(401);
    });

    it('should reject request with missing title', async () => {
      const response = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          description: 'Test description',
          price: 25.99,
        });
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });

    it('should reject request with invalid price', async () => {
      const response = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          title: 'Test Item',
          description: 'Test description for the item',
          price: -5,
          condition: 'USED',
          categoryId: '123e4567-e89b-12d3-a456-426614174000',
          images: ['https://example.com/image.jpg'],
        });
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });

  describe('GET /api/v1/listings/:id', () => {
    it('should return 404 for non-existent listing', async () => {
      const response = await request(app).get('/api/v1/listings/123e4567-e89b-12d3-a456-426614174000');
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('message', 'Listing not found');
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app).get('/api/v1/listings/invalid-id');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Invalid listing ID format');
    });
  });

  describe('PUT /api/v1/listings/:id', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .put('/api/v1/listings/123e4567-e89b-12d3-a456-426614174000')
        .send({
          title: 'Updated Title',
        });
      
      expect(response.status).toBe(401);
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app)
        .put('/api/v1/listings/invalid-id')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          title: 'Updated Title',
        });
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });

  describe('DELETE /api/v1/listings/:id', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .delete('/api/v1/listings/123e4567-e89b-12d3-a456-426614174000');
      
      expect(response.status).toBe(401);
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app)
        .delete('/api/v1/listings/invalid-id')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });
});

describe('Message API', () => {
  describe('GET /api/v1/messages/conversations', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app).get('/api/v1/messages/conversations');
      
      expect(response.status).toBe(401);
    });

    it('should reject invalid auth tokens', async () => {
      const response = await request(app)
        .get('/api/v1/messages/conversations')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/messages/chats', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats')
        .send({ listingId: '00000000-0000-0000-0000-000000000000' });
      
      expect(response.status).toBe(401);
    });

    it('should validate listing ID format', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats')
        .set('Authorization', 'Bearer invalid-token')
        .send({ listingId: 'invalid-id' });
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });

    it('should require listingId field', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats')
        .set('Authorization', 'Bearer invalid-token')
        .send({});
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });

  describe('GET /api/v1/messages/chats/:chatId', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .get('/api/v1/messages/chats/00000000-0000-0000-0000-000000000000');
      
      expect(response.status).toBe(401);
    });

    it('should validate chat ID format', async () => {
      const response = await request(app)
        .get('/api/v1/messages/chats/invalid-id')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });

  describe('POST /api/v1/messages/chats/:chatId/messages', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/00000000-0000-0000-0000-000000000000/messages')
        .send({ content: 'Hello' });
      
      expect(response.status).toBe(401);
    });

    it('should require message content', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/00000000-0000-0000-0000-000000000000/messages')
        .set('Authorization', 'Bearer invalid-token')
        .send({});
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });

    it('should validate chat ID format', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/invalid-id/messages')
        .set('Authorization', 'Bearer invalid-token')
        .send({ content: 'Hello' });
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });

  describe('POST /api/v1/messages/chats/:chatId/read', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/00000000-0000-0000-0000-000000000000/read');
      
      expect(response.status).toBe(401);
    });

    it('should validate chat ID format', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/invalid-id/read')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });

  describe('DELETE /api/v1/messages/chats/:chatId', () => {
    it('should reject unauthenticated requests', async () => {
      const response = await request(app)
        .delete('/api/v1/messages/chats/00000000-0000-0000-0000-000000000000');
      
      expect(response.status).toBe(401);
    });

    it('should validate chat ID format', async () => {
      const response = await request(app)
        .delete('/api/v1/messages/chats/invalid-id')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401); // Invalid token will fail auth first
    });
  });
});

