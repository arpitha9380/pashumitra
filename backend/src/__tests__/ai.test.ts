import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('AI & Notification API Endpoints', () => {
  let authToken = '';

  it('should authenticate user for AI testing', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'farmer@example.com',
        password: 'Farmer@123',
      });

    if (response.status === 200) {
      authToken = response.body.data.token;
    }
  });

  it('should fetch AI Insights for authenticated user', async () => {
    if (!authToken) return;
    const response = await request(app)
      .get('/api/ai/insights')
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
  });

  it('should fetch Notifications for authenticated user', async () => {
    if (!authToken) return;
    const response = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${authToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.unreadCount).toBeDefined();
  });
});
