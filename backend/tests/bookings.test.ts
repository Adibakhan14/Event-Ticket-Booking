import request from 'supertest';
import { bearer, book, createEvent, insertPastEvent, makePast, newUserToken, seatsOf, setup } from './helpers';

describe('POST /api/events/:id/book', () => {
  it('books tickets, stores the record and reduces seats', async () => {
    const { app, db, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken);
    const res = await book(app, userToken, event.id, 2);
    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({
      eventId: event.id, tickets: 2, totalPrice: 1000, status: 'confirmed',
    });
    expect(res.body.booking.bookedAt).toEqual(expect.any(String));
    expect(seatsOf(db, event.id)).toBe(98);
  });

  it('rounds the total price to 2 decimals', async () => {
    const { app, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken, { price: 19.99 });
    expect((await book(app, userToken, event.id, 3)).body.booking.totalPrice).toBe(59.97);
  });

  it('keeps the price at the time of booking when the price changes later', async () => {
    const { app, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken);
    await book(app, userToken, event.id, 2);
    await request(app).put(`/api/events/${event.id}`).set(bearer(adminToken)).send({ price: 900 });
    const mine = await request(app).get('/api/bookings/me').set(bearer(userToken));
    expect(mine.body.bookings[0].totalPrice).toBe(1000);
  });

  it('requires authentication', async () => {
    const { app, adminToken } = await setup();
    const event = await createEvent(app, adminToken);
    expect((await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 })).status).toBe(401);
  });

  it.each([[0], [-1], [1.5], ['2'], [null], [undefined], [101]])(
    'rejects tickets=%p with 400 and leaves seats unchanged',
    async (tickets) => {
      const { app, db, adminToken, userToken } = await setup();
      const event = await createEvent(app, adminToken); // 100 seats
      const res = await book(app, userToken, event.id, tickets);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/tickets/i);
      expect(seatsOf(db, event.id)).toBe(100);
    },
  );

  it('allows booking exactly the remaining seats, then reports sold out', async () => {
    const { app, db, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken, { seatsAvailable: 3 });
    expect((await book(app, userToken, event.id, 3)).status).toBe(201);
    expect(seatsOf(db, event.id)).toBe(0);
    const res = await book(app, userToken, event.id, 1);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/0 seats/i);
  });

  it('refuses a past event with 409 and leaves seats unchanged', async () => {
    const { app, db, userToken } = await setup();
    const id = insertPastEvent(db);
    const res = await book(app, userToken, id, 1);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/started/i);
    expect(seatsOf(db, id)).toBe(10);
  });

  it('returns 404 for an unknown event', async () => {
    const { app, userToken } = await setup();
    expect((await book(app, userToken, 999, 1)).status).toBe(404);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  const addSeats = (app: Parameters<typeof request>[0], token: string, id: number, seats: unknown) =>
    request(app).post(`/api/events/${id}/add-seats`).set(bearer(token)).send({ seats });

  it('lets an admin add seats', async () => {
    const { app, adminToken } = await setup();
    const event = await createEvent(app, adminToken);
    const res = await addSeats(app, adminToken, event.id, 50);
    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(150);
  });

  it('forbids a normal user', async () => {
    const { app, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken);
    expect((await addSeats(app, userToken, event.id, 5)).status).toBe(403);
  });

  it.each([[0], [-5], [2.5], ['x'], [undefined]])('rejects seats=%p with 400', async (seats) => {
    const { app, adminToken } = await setup();
    const event = await createEvent(app, adminToken);
    const res = await addSeats(app, adminToken, event.id, seats);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/seats/i);
  });

  it('returns 404 for an unknown event', async () => {
    const { app, adminToken } = await setup();
    expect((await addSeats(app, adminToken, 999, 5)).status).toBe(404);
  });
});

describe('GET /api/bookings/me', () => {
  it('requires authentication', async () => {
    const { app } = await setup();
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
  });

  it('lists only my bookings, newest first, with event details and canCancel', async () => {
    const { app, adminToken, userToken } = await setup();
    const other = await newUserToken(app);
    const event = await createEvent(app, adminToken);
    await book(app, userToken, event.id, 1);
    await book(app, userToken, event.id, 2);
    await book(app, other, event.id, 5);

    const res = await request(app).get('/api/bookings/me').set(bearer(userToken));
    expect(res.status).toBe(200);
    expect(res.body.bookings.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
    expect(res.body.bookings[0]).toMatchObject({ eventName: 'Rock Night', venue: 'City Arena', canCancel: true });
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  const cancel = (app: Parameters<typeof request>[0], token: string, id: number) =>
    request(app).post(`/api/bookings/${id}/cancel`).set(bearer(token));

  it('cancels my booking and returns the tickets to the event', async () => {
    const { app, db, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken);
    const booking = (await book(app, userToken, event.id, 4)).body.booking;
    expect(seatsOf(db, event.id)).toBe(96);

    const res = await cancel(app, userToken, booking.id);
    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ status: 'cancelled', canCancel: false });
    expect(seatsOf(db, event.id)).toBe(100);
  });

  it("forbids cancelling someone else's booking", async () => {
    const { app, db, adminToken, userToken } = await setup();
    const other = await newUserToken(app);
    const event = await createEvent(app, adminToken);
    const booking = (await book(app, userToken, event.id, 2)).body.booking;

    expect((await cancel(app, other, booking.id)).status).toBe(403);
    expect(seatsOf(db, event.id)).toBe(98);
  });

  it('cannot be cancelled twice and seats are returned only once', async () => {
    const { app, db, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken);
    const booking = (await book(app, userToken, event.id, 2)).body.booking;
    await cancel(app, userToken, booking.id);

    const second = await cancel(app, userToken, booking.id);
    expect(second.status).toBe(409);
    expect(second.body.error).toMatch(/already cancelled/i);
    expect(seatsOf(db, event.id)).toBe(100);
  });

  it('cannot be cancelled once the event has started', async () => {
    const { app, db, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken);
    const booking = (await book(app, userToken, event.id, 2)).body.booking;
    makePast(db, event.id);

    const res = await cancel(app, userToken, booking.id);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/started/i);
    expect(seatsOf(db, event.id)).toBe(98);
  });

  it('returns 404 for an unknown booking', async () => {
    const { app, userToken } = await setup();
    expect((await cancel(app, userToken, 999)).status).toBe(404);
  });
});

describe('DELETE /api/events/:id with bookings', () => {
  it('is rejected with 409 so bookings are never orphaned', async () => {
    const { app, adminToken, userToken } = await setup();
    const event = await createEvent(app, adminToken);
    await book(app, userToken, event.id, 1);
    const res = await request(app).delete(`/api/events/${event.id}`).set(bearer(adminToken));
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/bookings/i);
  });
});