import cors from 'cors';
import express from 'express';
import { Db } from './db';
import { authRouter } from './routes/auth';
import { eventsRouter } from './routes/events';
import { bookingsRouter } from './routes/bookings';

export function createApp(db: Db) {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/api/events', eventsRouter(db));
  app.use('/api/auth', authRouter(db));
  app.use('/api/bookings', bookingsRouter(db));
  return app;
}
