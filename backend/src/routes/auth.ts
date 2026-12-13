import { Router } from 'express';
import { Db } from '../db';
import { handleError } from '../errors';
import { AuthService } from '../services/authService';

export function authRouter(db: Db): Router {
  const router = Router();
  const service = new AuthService(db);

  router.post('/register', (req, res) => {
    try {
      res.status(201).json({ user: service.register(req.body ?? {}) });
    } catch (err) {
      handleError(err, res);
    }
  });

  router.post('/login', (req, res) => {
    try {
      res.json(service.login(req.body ?? {}));
    } catch (err) {
      handleError(err, res);
    }
  });

  return router;
}
