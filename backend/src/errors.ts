import { Response } from 'express';

export class ValidationError extends Error {}
export class ConflictError extends Error {}
export class UnauthorizedError extends Error {}
export class ForbiddenError extends Error {}
export class NotFoundError extends Error {}

/** Maps domain errors to HTTP responses so routes stay thin. */
export function handleError(err: unknown, res: Response): void {
  if (err instanceof ValidationError) res.status(400).json({ error: err.message });
  else if (err instanceof UnauthorizedError) res.status(401).json({ error: err.message });
  else if (err instanceof ForbiddenError) res.status(403).json({ error: err.message });
  else if (err instanceof NotFoundError) res.status(404).json({ error: err.message });
  else if (err instanceof ConflictError) res.status(409).json({ error: err.message });
  else res.status(500).json({ error: 'Internal server error' });
}
