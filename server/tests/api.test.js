import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/index.js';
import { generateQrToken, verifyQrToken } from '../src/utils/qr.js';

describe('IronPulse Fitness API & Security Tests', () => {
  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/members without token returns 401', async () => {
    const res = await request(app).get('/api/members');
    expect(res.status).toBe(401);
  });

  it('GET /api/finance/expenses without token returns 401', async () => {
    const res = await request(app).get('/api/finance/expenses');
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/register rejects invalid email with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: '123',
      firstName: 'Test',
      lastName: 'User',
    });
    expect(res.status).toBe(400);
  });

  it('QR token generation & HMAC verification works without exposing PII', () => {
    const code = 'IPF-2026-001';
    const token = generateQrToken(code);
    expect(token).toContain('IPF:');
    expect(token).not.toContain('@');
    expect(verifyQrToken(token)).toBe(code);
    expect(verifyQrToken('IPF:IPF-2026-001:tampered')).toBeNull();
  });

  it('Public endpoints return seeded plans, trainers, and classes', async () => {
    const [plansRes, trainersRes, classesRes] = await Promise.all([
      request(app).get('/api/public/plans'),
      request(app).get('/api/public/trainers'),
      request(app).get('/api/public/classes'),
    ]);
    expect(plansRes.status).toBe(200);
    expect(plansRes.body.plans.length).toBeGreaterThanOrEqual(4);
    expect(trainersRes.status).toBe(200);
    expect(trainersRes.body.trainers.length).toBeGreaterThanOrEqual(5);
    expect(classesRes.status).toBe(200);
    expect(classesRes.body.classes.length).toBeGreaterThanOrEqual(5);
  });

  it('All 4 demo accounts can log in and RBAC enforces role permissions', async () => {
    const login = async (email) =>
      request(app).post('/api/auth/login').send({ email, password: 'Demo@2026' });

    const [adminRes, recRes, trainerRes, memberRes] = await Promise.all([
      login('admin@ironpulse.fit'),
      login('reception1@ironpulse.fit'),
      login('trainer1@ironpulse.fit'),
      login('member1@ironpulse.fit'),
    ]);

    expect(adminRes.status).toBe(200);
    expect(recRes.status).toBe(200);
    expect(trainerRes.status).toBe(200);
    expect(memberRes.status).toBe(200);

    // Member cannot access admin dashboard or expenses
    const forbiddenAdmin = await request(app)
      .get('/api/comm/dashboard/admin')
      .set('Authorization', `Bearer ${memberRes.body.token}`);
    expect(forbiddenAdmin.status).toBe(403);

    // Admin can access dashboard stats
    const adminDash = await request(app)
      .get('/api/comm/dashboard/admin')
      .set('Authorization', `Bearer ${adminRes.body.token}`);
    expect(adminDash.status).toBe(200);
    expect(adminDash.body.stats.totalMembers).toBeGreaterThanOrEqual(30);
  });

  it('POST /api/public/inquiries validates input and persists inquiry', async () => {
    const badRes = await request(app).post('/api/public/inquiries').send({
      name: 'A',
      email: 'invalid',
      message: 'hi',
    });
    expect(badRes.status).toBe(400);

    const okRes = await request(app).post('/api/public/inquiries').send({
      name: 'Test Visitor',
      email: 'visitor@example.com',
      type: 'GYM_TOUR',
      message: 'Would like to schedule a tour this week.',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.inquiry.type).toBe('GYM_TOUR');
  });

  it('Enforces RBAC: Receptionist & Trainer cannot access Admin-only finance/dashboard', async () => {
    const recLogin = await request(app).post('/api/auth/login').send({ email: 'reception1@ironpulse.fit', password: 'Demo@2026' });
    const trainerLogin = await request(app).post('/api/auth/login').send({ email: 'trainer1@ironpulse.fit', password: 'Demo@2026' });

    const recExpenses = await request(app).get('/api/finance/expenses').set('Authorization', `Bearer ${recLogin.body.token}`);
    expect(recExpenses.status).toBe(403);

    const trainerAdmin = await request(app).get('/api/comm/dashboard/admin').set('Authorization', `Bearer ${trainerLogin.body.token}`);
    expect(trainerAdmin.status).toBe(403);
  });

  it('Full Equipment CRUD + Maintenance workflow works end-to-end', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@ironpulse.fit', password: 'Demo@2026' });
    const token = adminLogin.body.token;

    const createRes = await request(app).post('/api/equipment').set('Authorization', `Bearer ${token}`).send({
      name: 'Test Squat Rack',
      category: 'Strength',
      condition: 'GOOD',
      location: 'Zone A',
    });
    expect(createRes.status).toBe(201);
    const eqId = createRes.body.equipment.id;

    const editRes = await request(app).put(`/api/equipment/${eqId}`).set('Authorization', `Bearer ${token}`).send({
      condition: 'EXCELLENT',
    });
    expect(editRes.status).toBe(200);
    expect(editRes.body.equipment.condition).toBe('EXCELLENT');

    const maintRes = await request(app).post(`/api/equipment/${eqId}/maintenance`).set('Authorization', `Bearer ${token}`).send({
      issue: 'Routine bolt tightening',
      status: 'RESOLVED',
    });
    expect(maintRes.status).toBe(201);

    const delRes = await request(app).delete(`/api/equipment/${eqId}`).set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
  });

  it('Expense CRUD and CSV/PDF financial report exports work for Admin', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({ email: 'admin@ironpulse.fit', password: 'Demo@2026' });
    const token = adminLogin.body.token;

    const expRes = await request(app).post('/api/finance/expenses').set('Authorization', `Bearer ${token}`).send({
      title: 'Test Utility Bill',
      category: 'UTILITIES',
      amount: 120.5,
    });
    expect(expRes.status).toBe(201);
    const expId = expRes.body.expense.id;

    const csvRes = await request(app).get('/api/finance/reports/csv').set('Authorization', `Bearer ${token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain('Type,Date,Reference/Title');

    const pdfRes = await request(app).get('/api/finance/reports/pdf').set('Authorization', `Bearer ${token}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    const delRes = await request(app).delete(`/api/finance/expenses/${expId}`).set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
  });
});
