import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api';
import { ErrorBanner, SuccessBanner, ghostBtn, inputClass, primaryBtn } from '../components/ui';
import { formatDateTime, toLocalInput } from '../lib/format';
import type { EventItem } from '../types';

const BLANK = { code: '', name: '', venue: '', category: 'concert', dateTime: '', price: '', seatsAvailable: '' };

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [form, setForm] = useState(BLANK);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState<Record<number, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try { setEvents((await api.searchEvents(new URLSearchParams())).events); } catch (e) { setError(errorMessage(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  /** Runs an admin action, then refreshes the list and reports the outcome. */
  async function run(action: () => Promise<unknown>, success: string) {
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(success);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.dateTime) return setError('Pick a date and time');
    const payload = {
      ...form,
      dateTime: new Date(form.dateTime).toISOString(),
      price: Number(form.price),
      seatsAvailable: Number(form.seatsAvailable),
    };
    await run(
      () => (editingId ? api.updateEvent(editingId, payload) : api.createEvent(payload)),
      editingId ? 'Event updated.' : 'Event created.',
    );
    setForm(BLANK);
    setEditingId(null);
  }

  function startEdit(ev: EventItem) {
    setEditingId(ev.id);
    setForm({ ...ev, dateTime: toLocalInput(ev.dateTime), price: String(ev.price), seatsAvailable: String(ev.seatsAvailable) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <section className="space-y-6">
      <form onSubmit={submit} className="grid gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-4">
        <h2 className="font-semibold sm:col-span-2 lg:col-span-4">{editingId ? 'Edit event' : 'Add a new event'}</h2>
        <input className={inputClass} placeholder="Event code (unique)" aria-label="Code" value={form.code} onChange={set('code')} required />
        <input className={inputClass} placeholder="Name" aria-label="Event name" value={form.name} onChange={set('name')} required />
        <input className={inputClass} placeholder="Venue" aria-label="Event venue" value={form.venue} onChange={set('venue')} required />
        <select className={inputClass} aria-label="Event category" value={form.category} onChange={set('category')}>
          {['concert', 'conference', 'sports', 'theatre'].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input className={inputClass} type="datetime-local" aria-label="Date and time" value={form.dateTime} onChange={set('dateTime')} required />
        <input className={inputClass} type="number" min={0} step="0.01" placeholder="Ticket price ₹" aria-label="Ticket price" value={form.price} onChange={set('price')} required />
        <input className={inputClass} type="number" min={0} step={1} placeholder="Seats available" aria-label="Seats available" value={form.seatsAvailable} onChange={set('seatsAvailable')} required />
        <div className="flex gap-2">
          <button className={primaryBtn}>{editingId ? 'Save changes' : 'Add event'}</button>
          {editingId && <button type="button" className={ghostBtn} onClick={() => { setEditingId(null); setForm(BLANK); }}>Cancel</button>}
        </div>
      </form>

      <SuccessBanner>{notice}</SuccessBanner>
      <ErrorBanner>{error}</ErrorBanner>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr><th className="p-3">Event</th><th>Date</th><th>Seats</th><th>Add seats</th><th /></tr>
          </thead>
          <tbody>
            {events.map((ev) => (
              <tr key={ev.id} className="border-t border-slate-100">
                <td className="p-3"><p className="font-medium">{ev.name}</p><p className="text-xs text-slate-500">{ev.code} · {ev.venue}</p></td>
                <td>{formatDateTime(ev.dateTime)}</td>
                <td>{ev.seatsAvailable}</td>
                <td>
                  <div className="flex gap-1">
                    <input className={`${inputClass} w-20`} type="number" min={1} aria-label={`Seats to add to ${ev.name}`}
                      value={seatsToAdd[ev.id] ?? ''} onChange={(e) => setSeatsToAdd({ ...seatsToAdd, [ev.id]: e.target.value })} />
                    <button className={ghostBtn} disabled={!seatsToAdd[ev.id]}
                      onClick={() => run(() => api.addSeats(ev.id, Number(seatsToAdd[ev.id])), `Seats added to ${ev.name}.`).then(() => setSeatsToAdd({ ...seatsToAdd, [ev.id]: '' }))}>
                      Add
                    </button>
                  </div>
                </td>
                <td className="space-x-2 whitespace-nowrap p-3 text-right">
                  <button className="text-indigo-600 hover:underline" onClick={() => startEdit(ev)}>Edit</button>
                  <button className="text-rose-600 hover:underline"
                    onClick={() => window.confirm(`Delete ${ev.name}?`) && run(() => api.deleteEvent(ev.id), 'Event deleted.')}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}