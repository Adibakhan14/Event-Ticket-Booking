import { Router } from 'express';
import { Db } from '../db';
import { handleError } from '../errors';
import { authenticate, requireAdmin } from '../middleware/auth';
import { EventService } from '../services/eventService';

export function eventsRouter(db: Db): Router {
  const router = Router();
  const service = new EventService(db);
  router.use(authenticate);

  router.post('/', requireAdmin, (req, res) => {
    try {
      res.status(201).json({ event: service.create(req.body ?? {}) });
    } catch (err) {
      handleError(err, res);
    }
  });

  router.get('/', (_req, res) => {
    res.json({ events: service.listUpcoming() });
  });

  router.put('/:id', requireAdmin, (req, res) => {
    try {
      res.json({ event: service.update(Number(req.params.id), req.body ?? {}) });
    } catch (err) {
      handleError(err, res);
    }
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    try {
      service.remove(Number(req.params.id));
      res.status(204).end();
    } catch (err) {
      handleError(err, res);
    }
  });

  return router;
}