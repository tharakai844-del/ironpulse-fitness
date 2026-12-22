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
});
