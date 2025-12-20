import request from 'supertest';
import app from '../src/index';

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

    it('should reject registration with missing full name', async () => {
      const response = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: 'test@dcu.ie',
          password: 'Password123',
        });
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Validation error');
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

    it('should reject login with invalid email format', async () => {
      const response = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'not-an-email',
          password: 'Password123',
        });
      
      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/v1/auth/verify-email', () => {
    it('should reject OTP verification with invalid format', async () => {
      const response = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({
          email: 'test@dcu.ie',
          otp: '12345',
        });
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Validation error');
    });

    it('should reject OTP verification with missing email', async () => {
      const response = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({
          otp: '123456',
        });
      
      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/v1/auth/me', () => {
    it('should reject request without token', async () => {
      const response = await request(app).get('/api/v1/auth/me');
      
      expect(response.status).toBe(401);
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/auth/logout', () => {
    it('should allow logout without token', async () => {
      const response = await request(app)
        .post('/api/v1/auth/logout')
        .send({});
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('message', 'Logged out successfully');
    });
  });
});
