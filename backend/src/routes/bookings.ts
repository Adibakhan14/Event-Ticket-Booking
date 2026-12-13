import { Router } from 'express';
import { Db } from '../db';
import { AuthContext, authenticate } from '../middleware/auth';
import { BookingService } from '../services/bookingService';
import { handle, parseId } from './http';

export function bookingsRouter(db: Db): Router {
  const router = Router();
  const service = new BookingService(db);
  router.use(authenticate);

  router.get('/me', handle((_req, res) => {
    const { id } = res.locals.auth as AuthContext;
    res.json({ bookings: service.listForUser(id) });
  }));

  router.post('/:id/cancel', handle((req, res) => {
    const { id: userId } = res.locals.auth as AuthContext;
    res.json({ booking: service.cancel(userId, parseId(String(req.params.id))) });
  }));

  return router;
}