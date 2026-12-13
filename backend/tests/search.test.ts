import request from 'supertest';
import { bearer, createEvent, daysFromNow, insertPastEvent, setup } from './helpers';

const codes = (res: request.Response) => res.body.events.map((e: { code: string }) => e.code);

async function seed() {
  const ctx = await setup();
  const { app, db, adminToken, userToken } = ctx;
  await createEvent(app, adminToken, { code: 'A', name: 'Rock Night', venue: 'City Arena', category: 'concert', price: 500, dateTime: daysFromNow(7) });
  await createEvent(app, adminToken, { code: 'B', name: 'Tech Summit', venue: 'Expo Center', category: 'conference', price: 2000, dateTime: daysFromNow(20) });
  await createEvent(app, adminToken, { code: 'C', name: 'Derby Day', venue: 'City Stadium', category: 'sports', price: 100, dateTime: daysFromNow(3) });
  insertPastEvent(db, 'PAST', 'Rock Reunion');
  const search = (query: Record<string, string>) =>
    request(app).get('/api/events/search').set(bearer(userToken)).query(query);
  return { ...ctx, search };
}

describe('GET /api/events/search', () => {
  it('requires authentication', async () => {
    const { app } = await seed();
    expect((await request(app).get('/api/events/search')).status).toBe(401);
  });

  it('returns all upcoming events, soonest first, when no filter is given', async () => {
    const { search } = await seed();
    expect(codes(await search({}))).toEqual(['C', 'A', 'B']);
  });

  it('matches name partially and case-insensitively, excluding past events', async () => {
    const { search } = await seed();
    expect(codes(await search({ name: 'ROCK' }))).toEqual(['A']);
  });

  it('matches venue partially', async () => {
    const { search } = await seed();
    expect(codes(await search({ venue: 'city' }))).toEqual(['C', 'A']);
  });

  it('matches category exactly, ignoring case', async () => {
    const { search } = await seed();
    expect(codes(await search({ category: 'SPORTS' }))).toEqual(['C']);
  });

  it('filters by date range', async () => {
    const { search } = await seed();
    expect(codes(await search({ from: daysFromNow(5), to: daysFromNow(10) }))).toEqual(['A']);
  });

  it('filters by price range (inclusive)', async () => {
    const { search } = await seed();
    expect(codes(await search({ minPrice: '100', maxPrice: '500' }))).toEqual(['C', 'A']);
  });

  it('combines filters', async () => {
    const { search } = await seed();
    expect(codes(await search({ venue: 'city', maxPrice: '300' }))).toEqual(['C']);
  });

  it('treats % as a literal character, not a wildcard', async () => {
    const { search } = await seed();
    expect(codes(await search({ name: '%' }))).toEqual([]);
  });

  it.each([
    [{ from: 'bogus' }, /from/i],
    [{ to: 'bogus' }, /to/i],
    [{ minPrice: 'abc' }, /minPrice/i],
    [{ maxPrice: '-1' }, /maxPrice/i],
    [{ minPrice: '500', maxPrice: '100' }, /price/i],
    [{ from: daysFromNow(9), to: daysFromNow(2) }, /from/i],
  ])('rejects invalid filters %j with 400', async (query, message) => {
    const { search } = await seed();
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });
});