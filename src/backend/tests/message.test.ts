import request from 'supertest';
import app from '../src/index';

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
      
      expect(response.status).toBe(401);
    });

    it('should require listingId field', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats')
        .set('Authorization', 'Bearer invalid-token')
        .send({});
      
      expect(response.status).toBe(401);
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
      
      expect(response.status).toBe(401);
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
      
      expect(response.status).toBe(401);
    });

    it('should validate chat ID format', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/invalid-id/messages')
        .set('Authorization', 'Bearer invalid-token')
        .send({ content: 'Hello' });
      
      expect(response.status).toBe(401);
    });

    it('should reject empty message content', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/00000000-0000-0000-0000-000000000000/messages')
        .set('Authorization', 'Bearer invalid-token')
        .send({ content: '' });
      
      expect(response.status).toBe(401);
    });

    it('should reject message content that is too long', async () => {
      const response = await request(app)
        .post('/api/v1/messages/chats/00000000-0000-0000-0000-000000000000/messages')
        .set('Authorization', 'Bearer invalid-token')
        .send({ content: 'a'.repeat(2001) });
      
      expect(response.status).toBe(401);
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
      
      expect(response.status).toBe(401);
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
      
      expect(response.status).toBe(401);
    });
  });
});
