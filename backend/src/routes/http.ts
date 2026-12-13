import { Request, RequestHandler, Response } from 'express';
import { handleError, ValidationError } from '../errors';

/** Wraps a handler so thrown domain errors become HTTP responses. */
export const handle =
  (fn: (req: Request, res: Response) => void): RequestHandler =>
  (req, res) => {
    try {
      fn(req, res);
    } catch (err) {
      handleError(err, res);
    }
  };

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new ValidationError('id must be a positive whole number');
  return id;
}
