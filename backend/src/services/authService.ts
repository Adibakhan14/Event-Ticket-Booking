import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Db } from '../db';
import { ConflictError, UnauthorizedError, ValidationError } from '../errors';

export const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';

export interface PublicUser {
  id: number;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

export class AuthService {
  constructor(private readonly db: Db) {}

  register(input: { name?: unknown; email?: unknown; password?: unknown }): PublicUser {
    const { name, email, password } = input;
    if (typeof name !== 'string' || !name.trim()) throw new ValidationError('Name is required');
    if (typeof email !== 'string' || /^\S+@\S+\.\S+$/.test(email) === false) {
      throw new ValidationError('A valid email is required');
    }
    if (typeof password !== 'string' || password.length < 8) {
      throw new ValidationError('Password must be at least 8 characters');
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (this.db.prepare('SELECT 1 FROM users WHERE email = ?').get(normalizedEmail)) {
      throw new ConflictError('Email already registered');
    }

    const hash = bcrypt.hashSync(password, 10);
    const result = this.db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name.trim(), normalizedEmail, hash);

    return { id: Number(result.lastInsertRowid), name: name.trim(), email: normalizedEmail, role: 'user' };
  }

  login(input: { email?: unknown; password?: unknown }): { token: string; user: PublicUser } {
    const { email, password } = input;
    if (typeof email !== 'string' || typeof password !== 'string') {
      throw new ValidationError('Email and password are required');
    }
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.trim().toLowerCase()) as
      | { id: number; name: string; email: string; password_hash: string; role: 'user' | 'admin' }
      | undefined;

    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      throw new UnauthorizedError('Invalid email or password');
    }
    const user: PublicUser = { id: row.id, name: row.name, email: row.email, role: row.role };
    const token = jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '1h' });
    return { token, user };
  }
}
