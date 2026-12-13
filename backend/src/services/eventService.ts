import { Db } from '../db';
import { ConflictError, NotFoundError, ValidationError } from '../errors';
import { EventInput, validateEventInput } from './eventValidator';
import { SearchFilters } from './searchFilters';


export interface EventDto extends EventInput {
  id: number;
}

interface EventRow {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  price: number;
  seats_available: number;
}

const toEvent = (r: EventRow): EventDto => ({
  id: r.id,
  code: r.code,
  name: r.name,
  venue: r.venue,
  category: r.category,
  dateTime: r.date_time,
  price: r.price,
  seatsAvailable: r.seats_available,
});

export class EventService {
  constructor(private readonly db: Db) {}

  create(input: Record<string, unknown>): EventDto {
    const data = validateEventInput(input);
    this.assertCodeAvailable(data.code);
    const result = this.db
      .prepare(
        `INSERT INTO events (code, name, venue, category, date_time, price, seats_available)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(data.code, data.name, data.venue, data.category, data.dateTime, data.price, data.seatsAvailable);
    return this.get(Number(result.lastInsertRowid));
  }

  get(id: number): EventDto {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    if (!row) throw new NotFoundError('Event not found');
    return toEvent(row);
  }

  /** Events that have not started yet, soonest first. */
  listUpcoming(now: Date = new Date()): EventDto[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC')
      .all(now.toISOString()) as EventRow[];
    return rows.map(toEvent);
  }

  /** Upcoming events matching every supplied filter, soonest first. Values are always bound parameters. */
  search(filters: SearchFilters, now: Date = new Date()): EventDto[] {
    const where = ['date_time > ?'];
    const params: (string | number)[] = [now.toISOString()];

    // `column` only ever comes from constants below, never from user input.
    const contains = (column: string, value?: string) => {
      if (!value) return;
      where.push(`${column} LIKE ? ESCAPE '\\'`);
      params.push(`%${value.replace(/[\\%_]/g, '\\$&')}%`);
    };
    contains('name', filters.name);
    contains('venue', filters.venue);
    if (filters.category) { where.push('category = ?'); params.push(filters.category); }
    if (filters.from) { where.push('date_time >= ?'); params.push(filters.from); }
    if (filters.to) { where.push('date_time <= ?'); params.push(filters.to); }
    if (filters.minPrice !== undefined) { where.push('price >= ?'); params.push(filters.minPrice); }
    if (filters.maxPrice !== undefined) { where.push('price <= ?'); params.push(filters.maxPrice); }

    const rows = this.db
      .prepare(`SELECT * FROM events WHERE ${where.join(' AND ')} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];
    return rows.map(toEvent);
  }

  /** Partial update: unspecified fields keep their current value. */
  update(id: number, input: Record<string, unknown>): EventDto {
    const data = validateEventInput({ ...this.get(id), ...input });
    this.assertCodeAvailable(data.code, id);
    this.db
      .prepare(
        `UPDATE events SET code = ?, name = ?, venue = ?, category = ?, date_time = ?,
         price = ?, seats_available = ? WHERE id = ?`,
      )
      .run(data.code, data.name, data.venue, data.category, data.dateTime, data.price, data.seatsAvailable, id);
    return this.get(id);
  }

  addSeats(id: number, seats: unknown): EventDto {
    if (!Number.isInteger(seats) || (seats as number) < 1) {
      throw new ValidationError('seats must be a whole number of at least 1');
    }
    const result = this.db
      .prepare('UPDATE events SET seats_available = seats_available + ? WHERE id = ?')
      .run(seats as number, id);
    if (result.changes === 0) throw new NotFoundError('Event not found');
    return this.get(id);
  }

  remove(id: number): void {
    if (this.db.prepare('SELECT 1 FROM bookings WHERE event_id = ? LIMIT 1').get(id)) {
      throw new ConflictError('Cannot delete an event that has bookings');
    }
    if (this.db.prepare('DELETE FROM events WHERE id = ?').run(id).changes === 0) {
      throw new NotFoundError('Event not found');
    }
  }

  private assertCodeAvailable(code: string, ignoreId?: number): void {
    const clash = this.db.prepare('SELECT id FROM events WHERE code = ?').get(code) as { id: number } | undefined;
    if (clash && clash.id !== ignoreId) throw new ConflictError('Event code already exists');
  }
}