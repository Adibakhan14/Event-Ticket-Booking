import request from 'supertest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';

// Tests use SQLite's in-memory mode for speed; the real app uses a file DB (see server.ts).
const makeApp = () => createApp(createDb(':memory:'));
const valid = { name: 'Adiba', email: 'adiba@example.com', password: 'secret123' };

describe('POST /api/auth/register', () => {
  it('creates a user and never returns the password', async () => {
    const res = await request(makeApp()).post('/api/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Adiba', email: 'adiba@example.com', role: 'user' });
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('rejects a duplicate email with 409', async () => {
    const app = makeApp();
    await request(app).post('/api/auth/register').send(valid);
    const res = await request(app).post('/api/auth/register').send(valid);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  it.each([
    [{ ...valid, name: '' }, /name/i],
    [{ ...valid, email: 'not-an-email' }, /email/i],
    [{ ...valid, password: 'short' }, /password/i],
  ])('rejects invalid input with 400', async (body, message) => {
    const res = await request(makeApp()).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });
});

describe('POST /api/auth/login', () => {
  const login = (app: ReturnType<typeof makeApp>, body: object) =>
    request(app).post('/api/auth/login').send(body);

  it('returns a JWT and the user for valid credentials', async () => {
    const app = makeApp();
    await request(app).post('/api/auth/register').send(valid);
    const res = await login(app, { email: valid.email, password: valid.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(valid.email);
  });

  it('rejects a wrong password with 401', async () => {
    const app = makeApp();
    await request(app).post('/api/auth/register').send(valid);
    const res = await login(app, { email: valid.email, password: 'wrong-pass' });
    expect(res.status).toBe(401);
  });

  it('rejects an unknown email with the same 401 message', async () => {
    const res = await login(makeApp(), { email: 'ghost@example.com', password: 'whatever1' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid email or password');
  });
});
