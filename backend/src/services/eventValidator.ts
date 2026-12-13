import { ValidationError } from '../errors';

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  price: number;
  seatsAvailable: number;
}

function requiredText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new ValidationError(`${field} is required`);
  return value.trim();
}

/** Validates a complete event payload and returns a clean, normalised copy. */
export function validateEventInput(input: Record<string, unknown>): EventInput {
  const code = requiredText(input.code, 'code');
  const name = requiredText(input.name, 'name');
  const venue = requiredText(input.venue, 'venue');
  const category = requiredText(input.category, 'category').toLowerCase();

  const date = new Date(String(input.dateTime));
  if (typeof input.dateTime !== 'string' || Number.isNaN(date.getTime())) {
    throw new ValidationError('dateTime must be a valid date and time');
  }
  const { price, seatsAvailable } = input;
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) {
    throw new ValidationError('price must be a number of 0 or more');
  }
  if (!Number.isInteger(seatsAvailable) || (seatsAvailable as number) < 0) {
    throw new ValidationError('seatsAvailable must be a whole number of 0 or more');
  }
  return { code, name, venue, category, dateTime: date.toISOString(), price, seatsAvailable: seatsAvailable as number };
}
