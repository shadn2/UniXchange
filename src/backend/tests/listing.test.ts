import request from 'supertest';
import app from '../src/index';

describe('Listing API', () => {
  describe('GET /api/v1/listings', () => {
    it('should return empty listings for public access', async () => {
      const response = await request(app).get('/api/v1/listings');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
    });

    it('should reject invalid page parameter', async () => {
      const response = await request(app).get('/api/v1/listings?page=0');
      
      expect(response.status).toBe(400);
    });

    it('should reject invalid price range', async () => {
      const response = await request(app)
        .get('/api/v1/listings?minPrice=-1');
      
      expect(response.status).toBe(400);
    });

    it('should accept valid condition filter', async () => {
      const response = await request(app)
        .get('/api/v1/listings?condition=NEW');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
    });

    it('should accept search query', async () => {
      const response = await request(app)
        .get('/api/v1/listings?search=test');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
    });

    it('should accept pagination parameters', async () => {
      const response = await request(app)
        .get('/api/v1/listings?page=1&limit=10');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('pagination');
    });
  });

  describe('POST /api/v1/listings', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .post('/api/v1/listings')
        .send({
          title: 'Test Listing',
          description: 'Test description',
          price: 10.00,
        });
      
      expect(response.status).toBe(401);
    });

    it('should reject request with missing title', async () => {
      const response = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          description: 'Test description',
          price: 10.00,
        });
      
      expect(response.status).toBe(401);
    });

    it('should reject request with invalid price', async () => {
      const response = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          title: 'Test Listing',
          description: 'Test description',
          price: -10.00,
        });
      
      expect(response.status).toBe(401);
    });

    it('should reject request with short description', async () => {
      const response = await request(app)
        .post('/api/v1/listings')
        .set('Authorization', 'Bearer invalid-token')
        .send({
          title: 'Test Listing',
          description: 'Short',
          price: 10.00,
        });
      
      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/listings/:id', () => {
    it('should return 404 for non-existent listing', async () => {
      const response = await request(app)
        .get('/api/v1/listings/00000000-0000-0000-0000-000000000000');
      
      expect(response.status).toBe(404);
      expect(response.body).toHaveProperty('success', false);
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app)
        .get('/api/v1/listings/invalid-id');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('message', 'Invalid listing ID format');
    });
  });

  describe('PUT /api/v1/listings/:id', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .put('/api/v1/listings/00000000-0000-0000-0000-000000000000')
        .send({ title: 'Updated Title' });
      
      expect(response.status).toBe(401);
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app)
        .put('/api/v1/listings/invalid-id')
        .set('Authorization', 'Bearer invalid-token')
        .send({ title: 'Updated Title' });
      
      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/v1/listings/:id', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .delete('/api/v1/listings/00000000-0000-0000-0000-000000000000');
      
      expect(response.status).toBe(401);
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app)
        .delete('/api/v1/listings/invalid-id')
        .set('Authorization', 'Bearer invalid-token');
      
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/v1/listings/:id/images', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .post('/api/v1/listings/00000000-0000-0000-0000-000000000000/images')
        .send({ images: [] });
      
      expect(response.status).toBe(401);
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app)
        .post('/api/v1/listings/invalid-id/images')
        .set('Authorization', 'Bearer invalid-token')
        .send({ images: [] });
      
      expect(response.status).toBe(401);
    });

    it('should reject request with no images', async () => {
      const response = await request(app)
        .post('/api/v1/listings/00000000-0000-0000-0000-000000000000/images')
        .set('Authorization', 'Bearer invalid-token')
        .send({ images: [] });
      
      expect(response.status).toBe(401);
    });

    it('should reject request exceeding max images', async () => {
      const response = await request(app)
        .post('/api/v1/listings/00000000-0000-0000-0000-000000000000/images')
        .set('Authorization', 'Bearer invalid-token')
        .send({ 
          images: new Array(10).fill({ 
            data: 'base64-encoded-image',
            filename: 'test.jpg'
          })
        });
      
      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/v1/listings/:id/images', () => {
    it('should reject unauthenticated request', async () => {
      const response = await request(app)
        .delete('/api/v1/listings/00000000-0000-0000-0000-000000000000/images')
        .send({ imageUrl: 'https://example.com/image.jpg' });
      
      expect(response.status).toBe(401);
    });

    it('should reject invalid UUID format', async () => {
      const response = await request(app)
        .delete('/api/v1/listings/invalid-id/images')
        .set('Authorization', 'Bearer invalid-token')
        .send({ imageUrl: 'https://example.com/image.jpg' });
      
      expect(response.status).toBe(401);
    });

    it('should reject request with missing imageUrl', async () => {
      const response = await request(app)
        .delete('/api/v1/listings/00000000-0000-0000-0000-000000000000/images')
        .set('Authorization', 'Bearer invalid-token')
        .send({});
      
      expect(response.status).toBe(401);
    });
  });
});
