import { createApp } from './app';
import { createDb } from './db';
import { seedAdmin } from './seedAdmin';

const db = createDb(process.env.DB_PATH ?? 'tickets.db');
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  seedAdmin(db, { name: 'Admin', email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD });
}
createApp(db).listen(process.env.PORT ?? 4000, () => console.log('API running'));