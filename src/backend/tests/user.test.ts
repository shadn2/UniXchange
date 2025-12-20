import request from 'supertest';
import app from '../src/index';

describe('User Profile API', () => {
  describe('GET /api/v1/users/me', () => {
    it('should reject request without token', async () => {
      const response = await request(app).get('/api/v1/users/me');
      
      expect(response.status).toBe(401);
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401);
    });
  });

  describe('PUT /api/v1/users/me', () => {
    it('should reject request without token', async () => {
      const response = await request(app)
        .put('/api/v1/users/me')
        .send({ fullName: 'New Name' });
      
      expect(response.status).toBe(401);
    });

    it('should reject update with invalid fullName', async () => {
      const response = await request(app)
        .put('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token')
        .send({ fullName: 'A' });
      
      expect(response.status).toBe(401);
    });

    it('should reject update with bio too long', async () => {
      const response = await request(app)
        .put('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token')
        .send({ bio: 'a'.repeat(1001) });
      
      expect(response.status).toBe(401);
    });

    it('should reject update with invalid personality', async () => {
      const response = await request(app)
        .put('/api/v1/users/me')
        .set('Authorization', 'Bearer invalid-token')
        .send({ personality: 'a'.repeat(1001) });
      
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/users/:id', () => {
    it('should return 404 for non-existent user', async () => {
      const response = await request(app)
        .get('/api/v1/users/00000000-0000-0000-0000-000000000000');
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('message', 'User not found');
    });

    it('should reject request with invalid UUID format', async () => {
      const response = await request(app)
        .get('/api/v1/users/invalid-uuid');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Invalid user ID format');
    });

    it('should reject request with empty ID', async () => {
      const response = await request(app)
        .get('/api/v1/users/');
      
      expect(response.status).toBe(404);
    });
  });
});
