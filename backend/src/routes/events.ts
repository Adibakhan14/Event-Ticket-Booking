import { Router } from 'express';
import { Db } from '../db';
import { AuthContext, authenticate, requireAdmin } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { EventService } from '../services/eventService';
import { parseSearchFilters } from '../services/searchFilters';
import { handle, parseId } from './http';

export function eventsRouter(db: Db): Router {
  const router = Router();
  const events = new EventService(db);
  const bookings = new BookingService(db);
  router.use(authenticate);

  router.get('/', handle((_req, res) => {
    res.json({ events: events.listUpcoming() });
  }));

  // Must stay above any "/:id" GET route so "search" is not read as an id.
  router.get('/search', handle((req, res) => {
    res.json({ events: events.search(parseSearchFilters(req.query as Record<string, unknown>)) });
  }));

  router.post('/', requireAdmin, handle((req, res) => {
    res.status(201).json({ event: events.create(req.body ?? {}) });
  }));

  router.put('/:id', requireAdmin, handle((req, res) => {
    res.json({ event: events.update(parseId(String(req.params.id)), req.body ?? {}) });
  }));

  router.delete('/:id', requireAdmin, handle((req, res) => {
    events.remove(parseId(String(req.params.id)));
    res.status(204).end();
  }));

  router.post('/:id/book', handle((req, res) => {
    const { id: userId } = res.locals.auth as AuthContext;
    res.status(201).json({ booking: bookings.book(userId, parseId(String(req.params.id)), req.body?.tickets) });
  }));

  router.post('/:id/add-seats', requireAdmin, handle((req, res) => {
    res.json({ event: events.addSeats(parseId(String(req.params.id)), req.body?.seats) });
  }));

  return router;
}