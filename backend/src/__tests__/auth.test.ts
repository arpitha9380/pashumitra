import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Authentication API Endpoints', () => {
  const testEmail = `test_farmer_${Date.now()}@example.com`;
  let accessToken = '';
  let refreshCookies: string[] = [];

  it('should register a new farmer user successfully and ignore ADMIN role escalation', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Farmer',
        email: testEmail,
        password: 'Password@123',
        phone: '9876543210',
        role: 'ADMIN',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
    expect(response.body.data.user.email).toBe(testEmail);
    expect(response.body.data.user.role).toBe('FARMER');
    expect(response.headers['set-cookie']).toBeDefined();
  });

  it('should reject registration with duplicate email', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Duplicate Farmer',
        email: testEmail,
        password: 'Password@123',
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should login successfully with valid credentials and return /me', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        password: 'Password@123',
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
    accessToken = response.body.data.token;
    const setCookie = response.headers['set-cookie'];
    refreshCookies = Array.isArray(setCookie) ? setCookie : setCookie ? [setCookie] : [];

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe(testEmail);
  });

  it('should refresh access token using refresh cookie and logout cleanly', async () => {
    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', refreshCookies);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.token).toBeDefined();

    const logoutRes = await request(app).post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);
  });

  it('should reject login with invalid password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        password: 'WrongPassword123',
      });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
