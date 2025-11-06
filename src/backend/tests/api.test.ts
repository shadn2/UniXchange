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

  it('should return 501 for unimplemented auth routes', async () => {
    const response = await request(app).post('/api/v1/auth/register');
    
    expect(response.status).toBe(501);
    expect(response.body).toHaveProperty('message', 'Not implemented yet');
  });

  it('should return 501 for unimplemented listing routes', async () => {
    const response = await request(app).get('/api/v1/listings');
    
    expect(response.status).toBe(501);
    expect(response.body).toHaveProperty('message', 'Not implemented yet');
  });
});
