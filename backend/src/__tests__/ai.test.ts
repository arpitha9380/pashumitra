import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app.js';

describe('AI Decision Support & Upgraded Evidence-Grounded Copilot', () => {
  it('should analyze real farm milk drop + feed expense spike, support follow-ups, and run AI endpoints', async () => {
    const ts = Date.now();
    const reg = await request(app).post('/api/auth/register').send({
      name: 'AI Test Farmer',
      email: `ai_farmer_${ts}@example.com`,
      password: 'Password@123',
    });
    expect(reg.status).toBe(201);
    const token = reg.body.data.token;

    const farmRes = await request(app)
      .post('/api/farms')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Cauvery AI Dairy',
        location: 'Bypass Rd',
        district: 'Mandya',
        state: 'Karnataka',
        pincode: '571401',
        totalArea: 15,
        milkPricePerLiter: 50,
      });
    expect(farmRes.status).toBe(201);
    const farmId = farmRes.body.data.id;

    const animRes = await request(app)
      .post('/api/animals')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId,
        tagNumber: `TAG-AI-${ts}`,
        name: 'Kaveri',
        species: 'COW',
        breed: 'Holstein Friesian',
        gender: 'FEMALE',
        dateOfBirth: '2021-01-01',
        weight: 500,
        color: 'Black and White',
        purchaseDate: '2022-01-01',
        purchasePrice: 70000,
      });
    expect(animRes.status).toBe(201);
    const animalId = animRes.body.data.id;

    // Seed 7 days of baseline higher milk (20L/day) from 12-18 days ago + lower feed cost (150/day),
    // and 7 recent days of lower milk (14L/day) + higher feed cost (260/day) + recent Mastitis!
    for (let d = 18; d >= 12; d--) {
      const dt = new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      await request(app)
        .post(`/api/animals/${animalId}/milk`)
        .set('Authorization', `Bearer ${token}`)
        .send({ animalId, productionDate: dt, morningLiters: 11, eveningLiters: 9 });
      await request(app)
        .post(`/api/animals/${animalId}/feed`)
        .set('Authorization', `Bearer ${token}`)
        .send({ animalId, feedDate: dt, feedType: 'GREEN_FODDER', quantityKg: 16, cost: 150 });
    }
    for (let d = 6; d >= 0; d--) {
      const dt = new Date(Date.now() - d * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      await request(app)
        .post(`/api/animals/${animalId}/milk`)
        .set('Authorization', `Bearer ${token}`)
        .send({ animalId, productionDate: dt, morningLiters: 8, eveningLiters: 6 });
      await request(app)
        .post(`/api/animals/${animalId}/feed`)
        .set('Authorization', `Bearer ${token}`)
        .send({ animalId, feedDate: dt, feedType: 'CONCENTRATE', quantityKg: 14, cost: 260 });
    }

    const todayStr = new Date().toISOString().split('T')[0];
    await request(app)
      .post(`/api/animals/${animalId}/health`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        animalId,
        recordDate: todayStr,
        condition: 'Mastitis',
        symptoms: 'Reduced output',
        diagnosis: 'Subacute Mastitis',
        treatment: 'Antibiotics',
        medicine: 'Amoxicillin',
        veterinarian: 'Dr. Rao',
      });

    // Test both predict-milk and milk-forecast
    const resPredict = await request(app)
      .get(`/api/ai/predict-milk/${animalId}`)
      .set('Authorization', `Bearer ${token}`);
    const resForecast = await request(app)
      .get(`/api/ai/milk-forecast/${animalId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(resPredict.status).toBe(200);
    expect(resForecast.status).toBe(200);
    expect(resPredict.body.data.forecast7Days).toBeDefined();

    // Health risk, feed optimizer, anomalies, profit forecast, simulation, recommendations, briefing, report
    const riskRes = await request(app).get(`/api/ai/health-risk/${animalId}`).set('Authorization', `Bearer ${token}`);
    expect(riskRes.status).toBe(200);
    expect(riskRes.body.data.score).toBeGreaterThan(0);

    const feedRecRes = await request(app).get(`/api/ai/feed-recommendations/${animalId}`).set('Authorization', `Bearer ${token}`);
    expect(feedRecRes.status).toBe(200);

    const anomRes = await request(app).get(`/api/ai/anomalies?farmId=${farmId}`).set('Authorization', `Bearer ${token}`);
    expect(anomRes.status).toBe(200);

    const simRes = await request(app)
      .post('/api/ai/simulation')
      .set('Authorization', `Bearer ${token}`)
      .send({ farmId, milkProductionChangePercent: 10, milkPriceChangePerLiter: 2 });
    expect(simRes.status).toBe(200);
    expect(simRes.body.data.simulatedProfit).toBeGreaterThanOrEqual(simRes.body.data.currentProfit);

    const recsRes = await request(app).get(`/api/ai/recommendations?farmId=${farmId}`).set('Authorization', `Bearer ${token}`);
    expect(recsRes.status).toBe(200);
    expect(recsRes.body.data.length).toBeGreaterThanOrEqual(1);
    const recId = recsRes.body.data[0].id;

    const patchRec = await request(app)
      .patch(`/api/ai/recommendations/${recId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'ACKNOWLEDGED' });
    expect(patchRec.status).toBe(200);
    expect(patchRec.body.data.status).toBe('ACKNOWLEDGED');

    const briefRes = await request(app).get(`/api/ai/briefing?farmId=${farmId}`).set('Authorization', `Bearer ${token}`);
    expect(briefRes.status).toBe(200);

    const reportRes = await request(app)
      .post('/api/ai/report')
      .set('Authorization', `Bearer ${token}`)
      .send({ farmId });
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.executiveSummary).toContain('Cauvery AI Dairy');

    // Upgraded Evidence-Grounded Copilot test
    const copilotRes = await request(app)
      .post('/api/ai/copilot')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId,
        query: 'Why has milk production decreased in this farm while feed expenses increased?',
      });
    expect(copilotRes.status).toBe(200);
    expect(copilotRes.body.data.conversationId).toBeDefined();
    expect(copilotRes.body.data.response).toContain(`TAG-AI-${ts}`);
    expect(copilotRes.body.data.response).toContain('Mastitis');
    expect(copilotRes.body.data.evidence.confirmedFindings.length).toBeGreaterThan(0);
    expect(copilotRes.body.data.evidence.possibleFactors.length).toBeGreaterThan(0);

    // Follow-up question in the same conversation
    const followUpRes = await request(app)
      .post('/api/ai/copilot')
      .set('Authorization', `Bearer ${token}`)
      .send({
        farmId,
        conversationId: copilotRes.body.data.conversationId,
        query: 'What should we check first tomorrow?',
      });
    expect(followUpRes.status).toBe(200);
    expect(followUpRes.body.data.conversationId).toBe(copilotRes.body.data.conversationId);

    // Another user cannot hijack this conversationId
    const otherReg = await request(app).post('/api/auth/register').send({
      name: 'Other User',
      email: `other_ai_${ts}@example.com`,
      password: 'Password@123',
    });
    const hijackRes = await request(app)
      .post('/api/ai/copilot')
      .set('Authorization', `Bearer ${otherReg.body.data.token}`)
      .send({
        scope: 'ALL',
        conversationId: copilotRes.body.data.conversationId,
        query: 'Give me their history',
      });
    expect(hijackRes.status).toBe(403);
  });

  it('should greet users cleanly even when 0 farms exist, and guide on farm questions with 0 farms', async () => {
    const ts = Date.now();
    const zeroReg = await request(app).post('/api/auth/register').send({
      name: 'Zero Farm User',
      email: `zero_farm_${ts}@example.com`,
      password: 'Password@123',
    });
    expect(zeroReg.status).toBe(201);
    const zeroToken = zeroReg.body.data.token;

    const hiRes = await request(app)
      .post('/api/ai/copilot')
      .set('Authorization', `Bearer ${zeroToken}`)
      .send({ scope: 'ALL', query: 'hi' });
    expect(hiRes.status).toBe(200);
    expect(hiRes.body.data.intent).toBe('greeting');
    expect(hiRes.body.data.response).toContain('PashuMitra AI Decision Copilot');
    expect(hiRes.body.data.response).toContain('Try asking');

    const whatRes = await request(app)
      .post('/api/ai/copilot')
      .set('Authorization', `Bearer ${zeroToken}`)
      .send({ query: 'what can you do?' });
    expect(whatRes.status).toBe(200);
    expect(whatRes.body.data.intent).toBe('greeting');

    const farmQRes = await request(app)
      .post('/api/ai/copilot')
      .set('Authorization', `Bearer ${zeroToken}`)
      .send({
        conversationId: hiRes.body.data.conversationId,
        query: 'Why has milk production dropped?',
      });
    expect(farmQRes.status).toBe(200);
    expect(farmQRes.body.data.response).toContain('No authorized farms or operational records were found');
    expect(farmQRes.body.data.response).toContain('Farms');
  });
});
