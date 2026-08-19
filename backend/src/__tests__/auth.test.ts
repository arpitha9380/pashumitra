import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Authentication API Endpoints', () => {
  const testEmail = `test_farmer_${Date.now()}@example.com`;

  it('should register a new farmer user successfully', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Farmer',
        email: testEmail,
        password: 'Password@123',
        phone: '9876543210',
        role: 'FARMER',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
    expect(response.body.data.user.email).toBe(testEmail);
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

  it('should login successfully with valid credentials', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: testEmail,
        password: 'Password@123',
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();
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
