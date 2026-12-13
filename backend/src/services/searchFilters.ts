import { ValidationError } from '../errors';

export interface SearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  from?: string; // ISO 8601 UTC
  to?: string;   // ISO 8601 UTC
  minPrice?: number;
  maxPrice?: number;
}

function text(value: unknown, field: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new ValidationError(`${field} must be a single text value`);
  return value.trim() || undefined;
}

/** Parses a date; a date-only "to" is extended to the end of that day so it is inclusive. */
function instant(value: unknown, field: string, endOfDay: boolean): string | undefined {
  const s = text(value, field);
  if (s === undefined) return undefined;
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(s);
  const date = new Date(dateOnly && endOfDay ? `${s}T23:59:59.999Z` : s);
  if (Number.isNaN(date.getTime())) throw new ValidationError(`${field} must be a valid date`);
  return date.toISOString();
}

function price(value: unknown, field: string): number | undefined {
  const s = text(value, field);
  if (s === undefined) return undefined;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) throw new ValidationError(`${field} must be a number of 0 or more`);
  return n;
}

/** Validates the raw query string and returns typed filters. */
export function parseSearchFilters(query: Record<string, unknown>): SearchFilters {
  const filters: SearchFilters = {
    name: text(query.name, 'name'),
    venue: text(query.venue, 'venue'),
    category: text(query.category, 'category')?.toLowerCase(),
    from: instant(query.from, 'from', false),
    to: instant(query.to, 'to', true),
    minPrice: price(query.minPrice, 'minPrice'),
    maxPrice: price(query.maxPrice, 'maxPrice'),
  };
  if (filters.from && filters.to && filters.from > filters.to) {
    throw new ValidationError('from must not be after to');
  }
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    throw new ValidationError('minPrice must not be greater than maxPrice');
  }
  return filters;
}