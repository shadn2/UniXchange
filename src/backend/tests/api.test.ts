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

  it('should return 501 for unimplemented listing routes', async () => {
    const response = await request(app).get('/api/v1/listings');
    
    expect(response.status).toBe(501);
    expect(response.body).toHaveProperty('message', 'Not implemented yet');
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

