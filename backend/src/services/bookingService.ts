import { Db } from '../db';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors';

export interface BookingDto {
  id: number;
  userId: number;
  eventId: number;
  eventCode: string;
  eventName: string;
  venue: string;
  eventDateTime: string;
  tickets: number;
  totalPrice: number;
  bookedAt: string;
  status: 'confirmed' | 'cancelled';
  /** True when the booking is confirmed and the event has not started. */
  canCancel: boolean;
}

interface BookingRow {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: 'confirmed' | 'cancelled';
  event_code: string;
  event_name: string;
  event_venue: string;
  event_date_time: string;
}

const SELECT_BOOKING = `
  SELECT b.*, e.code AS event_code, e.name AS event_name, e.venue AS event_venue, e.date_time AS event_date_time
  FROM bookings b JOIN events e ON e.id = b.event_id`;

const roundMoney = (n: number) => Math.round(n * 100) / 100;

export class BookingService {
  /** The clock is injectable so time-dependent rules stay easy to test. */
  constructor(
    private readonly db: Db,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Books tickets atomically: the seat check, seat decrement and booking insert succeed or fail together. */
  book(userId: number, eventId: number, tickets: unknown): BookingDto {
    if (!Number.isInteger(tickets) || (tickets as number) < 1) {
      throw new ValidationError('tickets must be a whole number of at least 1');
    }
    const count = tickets as number;

    const run = this.db.transaction(() => {
      const event = this.db
        .prepare('SELECT price, date_time, seats_available FROM events WHERE id = ?')
        .get(eventId) as { price: number; date_time: string; seats_available: number } | undefined;
      if (!event) throw new NotFoundError('Event not found');

      const now = this.clock();
      if (new Date(event.date_time) <= now) throw new ConflictError('This event has already started');
      if (count > event.seats_available) {
        throw new ValidationError(`Cannot book ${count} tickets: only ${event.seats_available} seats available`);
      }

      this.db.prepare('UPDATE events SET seats_available = seats_available - ? WHERE id = ?').run(count, eventId);
      const result = this.db
        .prepare('INSERT INTO bookings (user_id, event_id, tickets, total_price, booked_at) VALUES (?, ?, ?, ?, ?)')
        .run(userId, eventId, count, roundMoney(event.price * count), now.toISOString());
      return Number(result.lastInsertRowid);
    });

    return this.getById(run());
  }

  /** Cancels a booking owned by userId and returns its tickets to the event. */
  cancel(userId: number, bookingId: number): BookingDto {
    const run = this.db.transaction(() => {
      const row = this.db.prepare(`${SELECT_BOOKING} WHERE b.id = ?`).get(bookingId) as BookingRow | undefined;
      if (!row) throw new NotFoundError('Booking not found');
      if (row.user_id !== userId) throw new ForbiddenError('You can only cancel your own bookings');
      if (row.status === 'cancelled') throw new ConflictError('Booking is already cancelled');
      if (new Date(row.event_date_time) <= this.clock()) {
        throw new ConflictError('The event has already started, so this booking can no longer be cancelled');
      }
      this.db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(bookingId);
      this.db.prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?').run(row.tickets, row.event_id);
    });
    run();
    return this.getById(bookingId);
  }

  listForUser(userId: number): BookingDto[] {
    const rows = this.db
      .prepare(`${SELECT_BOOKING} WHERE b.user_id = ? ORDER BY b.booked_at DESC, b.id DESC`)
      .all(userId) as BookingRow[];
    return rows.map((r) => this.toDto(r));
  }

  private getById(id: number): BookingDto {
    const row = this.db.prepare(`${SELECT_BOOKING} WHERE b.id = ?`).get(id) as BookingRow | undefined;
    if (!row) throw new NotFoundError('Booking not found');
    return this.toDto(row);
  }

  private toDto(r: BookingRow): BookingDto {
    return {
      id: r.id,
      userId: r.user_id,
      eventId: r.event_id,
      eventCode: r.event_code,
      eventName: r.event_name,
      venue: r.event_venue,
      eventDateTime: r.event_date_time,
      tickets: r.tickets,
      totalPrice: r.total_price,
      bookedAt: r.booked_at,
      status: r.status,
      canCancel: r.status === 'confirmed' && new Date(r.event_date_time) > this.clock(),
    };
  }
}