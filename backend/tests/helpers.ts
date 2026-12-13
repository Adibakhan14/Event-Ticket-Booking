import request from 'supertest';
import { createApp } from '../src/app';
import { createDb, Db } from '../src/db';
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

type App = ReturnType<typeof createApp>;

export async function createEvent(app: App, adminToken: string, over: Record<string, unknown> = {}) {
  const res = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload(over));
  return res.body.event as { id: number; code: string };
}

/** Inserts an already-started event directly, since the API only accepts it via admin and we need control. */
export function insertPastEvent(db: Db, code = 'PAST', name = 'Old Show', seats = 10): number {
  return Number(
    db
      .prepare(
        `INSERT INTO events (code, name, venue, category, date_time, price, seats_available)
         VALUES (?, ?, 'Hall', 'theatre', ?, 100, ?)`,
      )
      .run(code, name, daysFromNow(-1), seats).lastInsertRowid,
  );
}

export async function newUserToken(app: App, email = 'other@example.com'): Promise<string> {
  await request(app).post('/api/auth/register').send({ name: 'Other', email, password: 'secret123' });
  return (await request(app).post('/api/auth/login').send({ email, password: 'secret123' })).body.token as string;
}

export const book = (app: App, token: string, eventId: number, tickets: unknown) =>
  request(app).post(`/api/events/${eventId}/book`).set(bearer(token)).send({ tickets });

export const seatsOf = (db: Db, eventId: number): number =>
  (db.prepare('SELECT seats_available AS s FROM events WHERE id = ?').get(eventId) as { s: number }).s;

/** Moves an event into the past, simulating "the event has started". */
export const makePast = (db: Db, eventId: number) =>
  db.prepare('UPDATE events SET date_time = ? WHERE id = ?').run(daysFromNow(-1), eventId);
