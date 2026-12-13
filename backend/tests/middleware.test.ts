import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { authenticate, requireAdmin } from '../src/middleware/auth';
import { JWT_SECRET } from '../src/services/authService';

// A tiny app that exercises the middleware in isolation.
const app = express();
app.get('/me', authenticate, (_req, res) => res.json(res.locals.auth));
app.get('/admin', authenticate, requireAdmin, (_req, res) => res.json({ ok: true }));

const tokenFor = (role: string, expiresIn = 3600) =>
  jwt.sign({ sub: 7, role }, JWT_SECRET, { expiresIn });

describe('authenticate', () => {
  it('rejects a request without a token (401)', async () => {
    expect((await request(app).get('/me')).status).toBe(401);
  });
  it('rejects a malformed token (401)', async () => {
    const res = await request(app).get('/me').set('Authorization', 'Bearer garbage');
    expect(res.status).toBe(401);
  });
  it('rejects an expired token (401)', async () => {
    const res = await request(app).get('/me').set('Authorization', `Bearer ${tokenFor('user', -10)}`);
    expect(res.status).toBe(401);
  });
  it('rejects a token signed with another secret (401)', async () => {
    const forged = jwt.sign({ sub: 7, role: 'admin' }, 'other-secret');
    const res = await request(app).get('/me').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });
  it('accepts a valid token and exposes id and role', async () => {
    const res = await request(app).get('/me').set('Authorization', `Bearer ${tokenFor('user')}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 7, role: 'user' });
  });
});

describe('requireAdmin', () => {
  it('forbids a normal user (403)', async () => {
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${tokenFor('user')}`);
    expect(res.status).toBe(403);
  });
  it('allows an admin (200)', async () => {
    const res = await request(app).get('/admin').set('Authorization', `Bearer ${tokenFor('admin')}`);
    expect(res.status).toBe(200);
  });
});
