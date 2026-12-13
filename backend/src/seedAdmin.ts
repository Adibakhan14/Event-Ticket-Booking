import bcrypt from 'bcryptjs';
import { Db } from './db';

/** Ensures an admin account exists. Safe to call on every startup. */
export function seedAdmin(db: Db, admin: { name: string; email: string; password: string }): void {
  const email = admin.email.trim().toLowerCase();
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) return;
  db.prepare("INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, 'admin')").run(
    admin.name,
    email,
    bcrypt.hashSync(admin.password, 10),
  );
}
