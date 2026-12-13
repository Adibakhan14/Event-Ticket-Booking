import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api';
import { BookDialog } from '../components/BookDialog';
import { EventCard } from '../components/EventCard';
import { ErrorBanner, SuccessBanner, ghostBtn, inputClass, primaryBtn } from '../components/ui';
import { formatMoney } from '../lib/format';
import type { EventItem } from '../types';

const EMPTY = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };
type Filters = typeof EMPTY;
const CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export function EventsPage() {
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [bookError, setBookError] = useState('');

  const load = useCallback(async (f: Filters) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      Object.entries(f).forEach(([k, v]) => v && params.set(k, v));
      setEvents((await api.searchEvents(params)).events);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(EMPTY); }, [load]);

  const set = (k: keyof Filters) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFilters({ ...filters, [k]: e.target.value });

  function onSearch(e: FormEvent) {
    e.preventDefault();
    load(filters);
  }

  async function confirmBooking(tickets: number) {
    if (!selected) return;
    setBusy(true);
    setBookError('');
    try {
      const { booking } = await api.book(selected.id, tickets);
      setNotice(`Booked ${booking.tickets} ticket(s) for ${selected.name} (${formatMoney(booking.totalPrice)}).`);
      setSelected(null);
      await load(filters);
    } catch (e) {
      setBookError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-6">
      <form onSubmit={onSearch} className="grid gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <input className={inputClass} placeholder="Event name" aria-label="Name" value={filters.name} onChange={set('name')} />
        <input className={inputClass} placeholder="Venue" aria-label="Venue" value={filters.venue} onChange={set('venue')} />
        <select className={inputClass} aria-label="Category" value={filters.category} onChange={set('category')}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c} className="capitalize">{c}</option>)}
        </select>
        <div className="flex gap-2">
          <input className={inputClass} type="number" min={0} placeholder="Min ₹" aria-label="Min price" value={filters.minPrice} onChange={set('minPrice')} />
          <input className={inputClass} type="number" min={0} placeholder="Max ₹" aria-label="Max price" value={filters.maxPrice} onChange={set('maxPrice')} />
        </div>
        <label className="text-xs text-slate-500">From<input className={inputClass} type="date" value={filters.from} onChange={set('from')} /></label>
        <label className="text-xs text-slate-500">To<input className={inputClass} type="date" value={filters.to} onChange={set('to')} /></label>
        <div className="flex items-end gap-2 lg:col-span-2">
          <button className={primaryBtn}>Search</button>
          <button type="button" className={ghostBtn} onClick={() => { setFilters(EMPTY); load(EMPTY); }}>Clear</button>
        </div>
      </form>

      <SuccessBanner>{notice}</SuccessBanner>
      <ErrorBanner>{error}</ErrorBanner>

      {loading ? (
        <p className="text-slate-500">Loading events…</p>
      ) : events.length === 0 ? (
        <p className="rounded-2xl bg-white p-8 text-center text-slate-500">No upcoming events match your search.</p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} onBook={(e) => { setBookError(''); setNotice(''); setSelected(e); }} />
          ))}
        </div>
      )}

      {selected && (
        <BookDialog event={selected} busy={busy} error={bookError} onConfirm={confirmBooking} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}