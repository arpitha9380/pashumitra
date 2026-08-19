import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Tenant Isolation & Health Check', () => {
  it('should return 200 OK for API health check', async () => {
    const response = await request(app).get('/api/health-check');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should reject unauthenticated requests to protected route /api/farms', async () => {
    const response = await request(app).get('/api/farms');
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
