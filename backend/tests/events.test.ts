import request from 'supertest';
import { bearer, daysFromNow, eventPayload, setup } from './helpers';

describe('POST /api/events', () => {
  it('lets an admin create an event', async () => {
    const { app, adminToken } = await setup();
    const res = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload());
    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({ code: 'EVT-001', name: 'Rock Night', seatsAvailable: 100 });
    expect(res.body.event.id).toEqual(expect.any(Number));
  });

  it('rejects a normal user (403) and anonymous callers (401)', async () => {
    const { app, userToken } = await setup();
    expect((await request(app).post('/api/events').set(bearer(userToken)).send(eventPayload())).status).toBe(403);
    expect((await request(app).post('/api/events').send(eventPayload())).status).toBe(401);
  });

  it('rejects a duplicate event code with 409', async () => {
    const { app, adminToken } = await setup();
    await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload());
    const res = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload({ name: 'Other' }));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/code/i);
  });

  it.each([
    [{ name: '' }, /name/i],
    [{ venue: undefined }, /venue/i],
    [{ code: ' ' }, /code/i],
    [{ price: -5 }, /price/i],
    [{ seatsAvailable: 1.5 }, /seats/i],
    [{ seatsAvailable: -1 }, /seats/i],
    [{ dateTime: 'not-a-date' }, /date/i],
  ])('rejects invalid input %j with 400', async (override, message) => {
    const { app, adminToken } = await setup();
    const res = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload(override));
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(message);
  });
});

describe('GET /api/events', () => {
  it('requires authentication', async () => {
    const { app } = await setup();
    expect((await request(app).get('/api/events')).status).toBe(401);
  });

  it('lists only upcoming events, soonest first', async () => {
    const { app, adminToken, userToken } = await setup();
    const create = (over: Record<string, unknown>) => request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload(over));
    await create({ code: 'LATER', dateTime: daysFromNow(10) });
    await create({ code: 'SOON', dateTime: daysFromNow(2) });
    await create({ code: 'PAST', dateTime: daysFromNow(-3) });

    const res = await request(app).get('/api/events').set(bearer(userToken));
    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update details', async () => {
    const { app, adminToken } = await setup();
    const { body } = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload());
    const res = await request(app).put(`/api/events/${body.event.id}`).set(bearer(adminToken)).send({ name: 'Renamed', price: 750 });
    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ code: 'EVT-001', name: 'Renamed', price: 750 });
  });

  it("allows keeping its own code but rejects another event's code (409)", async () => {
    const { app, adminToken } = await setup();
    const a = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload({ code: 'A' }));
    await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload({ code: 'B' }));
    expect((await request(app).put(`/api/events/${a.body.event.id}`).set(bearer(adminToken)).send({ code: 'A' })).status).toBe(200);
    const clash = await request(app).put(`/api/events/${a.body.event.id}`).set(bearer(adminToken)).send({ code: 'B' });
    expect(clash.status).toBe(409);
  });

  it('returns 404 for an unknown event and 403 for a normal user', async () => {
    const { app, adminToken, userToken } = await setup();
    expect((await request(app).put('/api/events/999').set(bearer(adminToken)).send({ name: 'x' })).status).toBe(404);
    expect((await request(app).put('/api/events/1').set(bearer(userToken)).send({ name: 'x' })).status).toBe(403);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event, then 404s', async () => {
    const { app, adminToken } = await setup();
    const { body } = await request(app).post('/api/events').set(bearer(adminToken)).send(eventPayload());
    expect((await request(app).delete(`/api/events/${body.event.id}`).set(bearer(adminToken))).status).toBe(204);
    expect((await request(app).delete(`/api/events/${body.event.id}`).set(bearer(adminToken))).status).toBe(404);
  });

  it('forbids a normal user', async () => {
    const { app, userToken } = await setup();
    expect((await request(app).delete('/api/events/1').set(bearer(userToken))).status).toBe(403);
  });
});
