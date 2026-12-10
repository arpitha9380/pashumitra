import { describe, it, expect } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import { prisma } from '../utils/prisma.js';

describe('Hierarchical RBAC, Farm Assignments & Tenant Isolation', () => {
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

  it('should enforce farm ownership, farm-manager assignment scoping, and Super Admin controls', async () => {
    const ts = Date.now();
    const regA = await request(app).post('/api/auth/register').send({
      name: 'Owner A',
      email: `owner_a_${ts}@example.com`,
      password: 'Password@123',
    });
    const regB = await request(app).post('/api/auth/register').send({
      name: 'Owner B',
      email: `owner_b_${ts}@example.com`,
      password: 'Password@123',
    });
    const regMgr = await request(app).post('/api/auth/register').send({
      name: 'Assigned Manager',
      email: `mgr_${ts}@example.com`,
      password: 'Password@123',
    });

    expect(regA.status).toBe(201);
    expect(regB.status).toBe(201);
    expect(regMgr.status).toBe(201);

    const tokenA = regA.body.data.token;
    const tokenB = regB.body.data.token;
    const managerId = regMgr.body.data.user.id;

    // Create a Super Admin user directly in DB and promote Manager user role to FARM_MANAGER
    const adminHash = await bcrypt.hash('SuperAdmin@123', 10);
    await prisma.user.create({
      data: {
        name: 'Super Admin Test',
        email: `superadmin_${ts}@example.com`,
        passwordHash: adminHash,
        role: 'SUPER_ADMIN',
      },
    });
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: `superadmin_${ts}@example.com`,
      password: 'SuperAdmin@123',
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.token;

    // Super Admin updates manager user's role to FARM_MANAGER
    const roleUpdate = await request(app)
      .patch(`/api/admin/users/${managerId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'FARM_MANAGER' });
    expect(roleUpdate.status).toBe(200);
    expect(roleUpdate.body.data.role).toBe('FARM_MANAGER');

    // Re-login Manager to get updated role JWT
    const mgrLogin = await request(app).post('/api/auth/login').send({
      email: `mgr_${ts}@example.com`,
      password: 'Password@123',
    });
    const mgrToken = mgrLogin.body.data.token;

    // Owner A creates Farm A; Owner B creates Farm B
    const farmARes = await request(app)
      .post('/api/farms')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Farm A',
        location: 'Loc A',
        district: 'Mysuru',
        state: 'Karnataka',
        pincode: '570001',
        totalArea: 10,
        milkPricePerLiter: 48,
      });
    const farmBRes = await request(app)
      .post('/api/farms')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        name: 'Farm B',
        location: 'Loc B',
        district: 'Mandya',
        state: 'Karnataka',
        pincode: '571401',
        totalArea: 12,
      });

    expect(farmARes.status).toBe(201);
    expect(farmBRes.status).toBe(201);
    const farmAId = farmARes.body.data.id;
    const farmBId = farmBRes.body.data.id;

    // Owner B cannot read Farm A
    const forbiddenFarm = await request(app)
      .get(`/api/farms/${farmAId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbiddenFarm.status).toBe(403);

    // Owner A assigns Manager to Farm A
    const assignRes = await request(app)
      .post('/api/admin/assignments')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        farmId: farmAId,
        userEmail: `mgr_${ts}@example.com`,
        role: 'FARM_MANAGER',
        canEditRecords: true,
        canManageStaff: true,
      });
    expect(assignRes.status).toBe(201);

    // Manager can read Farm A, cannot read Farm B, and cannot create new farms
    const mgrFarms = await request(app)
      .get('/api/farms')
      .set('Authorization', `Bearer ${mgrToken}`);
    expect(mgrFarms.status).toBe(200);
    expect(mgrFarms.body.data.map((f: any) => f.id)).toEqual([farmAId]);

    const mgrForbiddenB = await request(app)
      .get(`/api/farms/${farmBId}`)
      .set('Authorization', `Bearer ${mgrToken}`);
    expect(mgrForbiddenB.status).toBe(403);

    const mgrCreateFarm = await request(app)
      .post('/api/farms')
      .set('Authorization', `Bearer ${mgrToken}`)
      .send({
        name: 'Unauthorized Farm',
        location: 'Loc',
        district: 'Mysuru',
        state: 'Karnataka',
        pincode: '570001',
        totalArea: 5,
      });
    expect(mgrCreateFarm.status).toBe(403);

    // Owner A creates an animal on Farm A and cannot transfer it to Farm B
    const animalPayload = {
      farmId: farmAId,
      tagNumber: `TAG-T-${ts}`,
      name: 'TestCow',
      species: 'COW',
      breed: 'Gir',
      gender: 'FEMALE',
      dateOfBirth: '2022-01-01',
      weight: 420,
      color: 'Brown',
      purchaseDate: '2023-01-01',
      purchasePrice: 55000,
    };
    const animalRes = await request(app)
      .post('/api/animals')
      .set('Authorization', `Bearer ${tokenA}`)
      .send(animalPayload);
    expect(animalRes.status).toBe(201);

    const transferRes = await request(app)
      .put(`/api/animals/${animalRes.body.data.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ ...animalPayload, farmId: farmBId });
    expect(transferRes.status).toBe(403);

    // Invalid animal ID returns 400
    const badIdRes = await request(app)
      .get('/api/animals/not-a-number')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(badIdRes.status).toBe(400);

    // Super Admin can fetch platform overview
    const ovRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ovRes.status).toBe(200);
    expect(ovRes.body.data.totalFarms).toBeGreaterThanOrEqual(2);
  });
});
