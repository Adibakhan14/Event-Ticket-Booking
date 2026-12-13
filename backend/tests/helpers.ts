import request from 'supertest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';
import { seedAdmin } from '../src/seedAdmin';

export const ADMIN = { name: 'Admin', email: 'admin@example.com', password: 'admin12345' };
export const USER = { name: 'Adiba', email: 'adiba@example.com', password: 'secret123' };

export async function setup() {
  const db = createDb(':memory:');
  seedAdmin(db, ADMIN);
  const app = createApp(db);
  await request(app).post('/api/auth/register').send(USER);
  const tokenFor = async (c: { email: string; password: string }) =>
    (await request(app).post('/api/auth/login').send({ email: c.email, password: c.password })).body
      .token as string;
  return { app, db, adminToken: await tokenFor(ADMIN), userToken: await tokenFor(USER) };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
export const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

export const eventPayload = (over: Record<string, unknown> = {}) => ({
  code: 'EVT-001',
  name: 'Rock Night',
  venue: 'City Arena',
  category: 'concert',
  dateTime: daysFromNow(7),
  price: 500,
  seatsAvailable: 100,
  ...over,
});
