import type { Booking, EventItem, User } from './types';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong');

let token: string | null = localStorage.getItem('token');
export function setToken(value: string | null) {
  token = value;
  if (value) localStorage.setItem('token', value);
  else localStorage.removeItem('token');
}

async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('auth:expired'));
    throw new ApiError(data.error ?? 'Something went wrong', res.status);
  }
  return data as T;
}

export type EventPayload = Omit<EventItem, 'id'>;

export const api = {
  register: (b: { name: string; email: string; password: string }) => request<{ user: User }>('/api/auth/register', 'POST', b),
  login: (b: { email: string; password: string }) => request<{ token: string; user: User }>('/api/auth/login', 'POST', b),
  searchEvents: (params: URLSearchParams) => request<{ events: EventItem[] }>(`/api/events/search?${params}`),
  createEvent: (b: EventPayload) => request<{ event: EventItem }>('/api/events', 'POST', b),
  updateEvent: (id: number, b: EventPayload) => request<{ event: EventItem }>(`/api/events/${id}`, 'PUT', b),
  deleteEvent: (id: number) => request<void>(`/api/events/${id}`, 'DELETE'),
  addSeats: (id: number, seats: number) => request<{ event: EventItem }>(`/api/events/${id}/add-seats`, 'POST', { seats }),
  book: (id: number, tickets: number) => request<{ booking: Booking }>(`/api/events/${id}/book`, 'POST', { tickets }),
  myBookings: () => request<{ bookings: Booking[] }>('/api/bookings/me'),
  cancel: (id: number) => request<{ booking: Booking }>(`/api/bookings/${id}/cancel`, 'POST'),
};