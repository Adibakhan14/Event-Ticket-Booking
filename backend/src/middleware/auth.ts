import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ForbiddenError, handleError, UnauthorizedError } from '../errors';
import { JWT_SECRET } from '../services/authService';

export interface AuthContext {
  id: number;
  role: 'user' | 'admin';
}

/** Verifies the Bearer token and stores the caller's identity on res.locals.auth. */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return handleError(new UnauthorizedError('Authentication required'), res);
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload;
    res.locals.auth = { id: Number(payload.sub), role: payload.role } as AuthContext;
    next();
  } catch {
    handleError(new UnauthorizedError('Invalid or expired token'), res);
  }
}

/** Must run after authenticate. */
export function requireAdmin(_req: Request, res: Response, next: NextFunction): void {
  if ((res.locals.auth as AuthContext | undefined)?.role !== 'admin') {
    return handleError(new ForbiddenError('Admin access required'), res);
  }
  next();
}
