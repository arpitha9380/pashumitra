import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('Operational Modules: Workforce, Photo Monitoring, Livestock, Analytics & Reports', () => {
  it('should execute complete end-to-end workflows across all core and new modules', async () => {
    const ts = Date.now();
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Multi Farm Owner',
      email: `e2e_owner_${ts}@example.com`,
      password: 'Password@123',
    });
    expect(reg.status).toBe(201);
    const token = reg.body.data.token;

    // 1. Create two farms with distinct per-farm milk prices
    const f1Res = await request(app)
      .post('/api/farms')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Alpha Dairy',
        location: 'Road 1',
        district: 'Mysuru',
        state: 'Karnataka',
        pincode: '570001',
        totalArea: 14,
        milkPricePerLiter: 52,
      });
    const f2Res = await request(app)
      .post('/api/farms')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Beta Dairy',
        location: 'Road 2',
        district: 'Hassan',
        state: 'Karnataka',
        pincode: '573201',
        totalArea: 18,
        milkPricePerLiter: 44,
      });
    expect(f1Res.status).toBe(201);
    expect(f2Res.status).toBe(201);
    const farm1Id = f1Res.body.data.id;
    const farm2Id = f2Res.body.data.id;

    // 2. Create Animal + Health + Overdue Vaccination + Feed + Milk + Breeding + Expense
    const animRes = await request(app)
      .post('/api/animals')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId: farm1Id,
        tagNumber: `TAG-E2E-${ts}`,
        name: 'Ganga',
        species: 'COW',
        breed: 'Holstein Friesian',
        gender: 'FEMALE',
        dateOfBirth: '2021-05-10',
        weight: 490,
        color: 'Black and White',
        purchaseDate: '2022-06-01',
        purchasePrice: 75000,
      });
    expect(animRes.status).toBe(201);
    const animalId = animRes.body.data.id;

    const todayStr = new Date().toISOString().split('T')[0];
    const pastDateStr = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const healthRes = await request(app)
      .post(`/api/animals/${animalId}/health`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        animalId,
        recordDate: todayStr,
        condition: 'Mastitis',
        symptoms: 'Swollen udder',
        diagnosis: 'Mild mastitis',
        treatment: 'Antibiotic infusion',
        medicine: 'Ceftiofur',
        veterinarian: 'Dr. Rao',
      });
    expect(healthRes.status).toBe(201);

    const vacRes = await request(app)
      .post(`/api/animals/${animalId}/vaccinations`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        animalId,
        vaccineName: 'FMD Booster',
        vaccinationDate: '2025-01-01',
        nextDueDate: pastDateStr,
        veterinarian: 'Dr. Rao',
      });
    expect(vacRes.status).toBe(201);

    const feedRes = await request(app)
      .post(`/api/animals/${animalId}/feed`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        animalId,
        feedDate: todayStr,
        feedType: 'GREEN_FODDER',
        quantityKg: 18,
        cost: 240,
      });
    expect(feedRes.status).toBe(201);

    const milkRes = await request(app)
      .post(`/api/animals/${animalId}/milk`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        animalId,
        productionDate: todayStr,
        morningLiters: 9.5,
        eveningLiters: 8.5,
        quality: 'EXCELLENT',
      });
    expect(milkRes.status).toBe(201);
    expect(milkRes.body.data.totalLiters).toBe(18);

    const breedRes = await request(app)
      .post(`/api/animals/${animalId}/breeding`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        animalId,
        breedingDate: todayStr,
        method: 'ARTIFICIAL_INSEMINATION',
        bullBreed: 'Holstein Friesian',
        pregnancyStatus: 'CONFIRMED',
      });
    expect(breedRes.status).toBe(201);

    const expRes = await request(app)
      .post('/api/expenses')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId: farm1Id,
        expenseDate: todayStr,
        category: 'FEED',
        description: 'Silage batch',
        amount: 3200,
      });
    expect(expRes.status).toBe(201);

    // 3. Workforce Management CRUD + unique staffCode + status toggle + farm-wise summary
    const staffRes = await request(app)
      .post('/api/workforce')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId: farm1Id,
        staffCode: `STF-${ts}`,
        name: 'Raju Gowda',
        phone: '+91 99001 22334',
        position: 'MILKING',
        responsibilities: 'Morning and evening milking operations',
        joiningDate: '2024-02-01',
        status: 'ACTIVE',
      });
    expect(staffRes.status).toBe(201);
    const staffId = staffRes.body.data.id;

    // Duplicate staffCode in same farm should fail
    const dupStaff = await request(app)
      .post('/api/workforce')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId: farm1Id,
        staffCode: `STF-${ts}`,
        name: 'Other Worker',
        phone: '+91 99001 99999',
        position: 'FEEDING',
        responsibilities: 'Feeding',
        joiningDate: '2024-02-01',
      });
    expect(dupStaff.status).toBe(400);

    const statusRes = await request(app)
      .patch(`/api/workforce/${staffId}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'INACTIVE' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe('INACTIVE');

    const wfList = await request(app)
      .get(`/api/workforce?farmId=${farm1Id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(wfList.status).toBe(200);
    expect(wfList.body.summary.totalWorkers).toBe(1);
    expect(wfList.body.summary.inactiveWorkers).toBe(1);

    // 4. Farm Monitoring Photo Evidence (both with GPS and without GPS)
    const sampleImg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
    const photoGpsRes = await request(app)
      .post('/api/monitoring')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId: farm1Id,
        category: 'HYGIENE',
        title: 'Milking parlor floor wash',
        imageUrl: sampleImg,
        latitude: 12.2958,
        longitude: 76.6394,
        accuracyMeters: 12,
      });
    expect(photoGpsRes.status).toBe(201);
    expect(photoGpsRes.body.data.latitude).toBe(12.2958);

    const photoNoGpsRes = await request(app)
      .post('/api/monitoring')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId: farm2Id,
        category: 'FEED_STORAGE',
        title: 'Dry fodder storage check',
        imageUrl: sampleImg,
        locationLabel: 'Storage Shed 2',
      });
    expect(photoNoGpsRes.status).toBe(201);
    expect(photoNoGpsRes.body.data.latitude).toBeNull();

    const monFilter = await request(app)
      .get(`/api/monitoring?farmId=${farm1Id}&category=HYGIENE`)
      .set('Authorization', `Bearer ${token}`);
    expect(monFilter.status).toBe(200);
    expect(monFilter.body.data.length).toBe(1);

    // 5. Dashboard Summary, Farm Comparison, Notifications & Reports
    const dashSummary = await request(app)
      .get(`/api/dashboard/summary?farmId=${farm1Id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(dashSummary.status).toBe(200);
    expect(dashSummary.body.data.milkTodayLiters).toBe(18);
    expect(dashSummary.body.data.vaccinationsOverdue).toBe(1);
    expect(dashSummary.body.data.monitoringPhotosCount).toBe(1);

    const compRes = await request(app)
      .get('/api/dashboard/farm-comparison')
      .set('Authorization', `Bearer ${token}`);
    expect(compRes.status).toBe(200);
    expect(compRes.body.data.length).toBe(2);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${token}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.unreadCount).toBeGreaterThanOrEqual(1);

    const repRes = await request(app)
      .get(`/api/reports?range=monthly&type=all&farmId=${farm1Id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(repRes.status).toBe(200);
    expect(repRes.body.data.milk.length).toBe(1);
    expect(repRes.body.data.workforce.length).toBe(1);
    expect(repRes.body.data.monitoring.length).toBe(1);

    // 6. Atomic Sale updates Animal status to SOLD
    const saleRes = await request(app)
      .post('/api/sales')
      .set('Authorization', `Bearer ${token}`)
      .send({
        animalId,
        saleDate: todayStr,
        buyerName: 'KMF Co-op',
        salePrice: 82000,
      });
    expect(saleRes.status).toBe(201);

    const soldAnimal = await request(app)
      .get(`/api/animals/${animalId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(soldAnimal.body.data.status).toBe('SOLD');
  });
});
