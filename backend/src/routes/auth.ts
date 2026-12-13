import { Router } from 'express';
import { Db } from '../db';
import { handle } from './http';
import { AuthService } from '../services/authService';

export function authRouter(db: Db): Router {
  const router = Router();
  const service = new AuthService(db);

  router.post('/register', handle((req, res) => {
    res.status(201).json({ user: service.register(req.body ?? {}) });
  }));

  router.post('/login', handle((req, res) => {
    res.json(service.login(req.body ?? {}));
  }));

  return router;
}
