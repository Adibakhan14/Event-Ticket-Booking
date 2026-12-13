import request from 'supertest';
import { createApp } from '../src/app';
import { createDb } from '../src/db';
import { seedAdmin } from '../src/seedAdmin';

const admin = { name: 'Admin', email: 'Admin@Example.com', password: 'admin12345' };

describe('seedAdmin', () => {
  it('creates an admin who can log in with the admin role', async () => {
    const db = createDb(':memory:');
    seedAdmin(db, admin);
    const res = await request(createApp(db))
      .post('/api/auth/login')
      .send({ email: 'admin@example.com', password: admin.password });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('is idempotent', () => {
    const db = createDb(':memory:');
    seedAdmin(db, admin);
    seedAdmin(db, admin);
    const row = db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number };
    expect(row.c).toBe(1);
  });
});
