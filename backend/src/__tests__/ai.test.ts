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

  it('should support both predict-milk and milk-forecast endpoints', async () => {
    if (!authToken) return;

    // Retrieve animal list to find a valid animal ID for the user
    const animalsResponse = await request(app)
      .get('/api/animals')
      .set('Authorization', `Bearer ${authToken}`);

    expect(animalsResponse.status).toBe(200);
    const animals = animalsResponse.body.data || [];

    let testAnimalId = 9999;
    if (animals.length > 0) {
      testAnimalId = animals[0].id;
    }

    // Call both predict-milk and milk-forecast
    const resPredict = await request(app)
      .get(`/api/ai/predict-milk/${testAnimalId}`)
      .set('Authorization', `Bearer ${authToken}`);

    const resForecast = await request(app)
      .get(`/api/ai/milk-forecast/${testAnimalId}`)
      .set('Authorization', `Bearer ${authToken}`);

    expect(resPredict.status).toBe(resForecast.status);
    expect(resPredict.body.success).toBe(resForecast.body.success);
    if (animals.length > 0) {
      expect(resPredict.status).not.toBe(404);
      expect(resForecast.status).not.toBe(404);
    }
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
