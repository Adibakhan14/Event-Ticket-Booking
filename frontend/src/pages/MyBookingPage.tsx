import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import { ErrorBanner, SuccessBanner } from '../components/ui';
import { formatDateTime, formatMoney } from '../lib/format';
import type { Booking } from '../types';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    try { setBookings((await api.myBookings()).bookings); } catch (e) { setError(errorMessage(e)); }
  };
  useEffect(() => { load(); }, []);

  async function cancel(b: Booking) {
    if (!window.confirm(`Cancel ${b.tickets} ticket(s) for ${b.eventName}?`)) return;
    setError('');
    try {
      await api.cancel(b.id);
      setNotice('Booking cancelled. Your tickets were returned to the event.');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!bookings) return <p className="text-slate-500">{error || 'Loading bookings…'}</p>;

  return (
    <section className="space-y-4">
      <SuccessBanner>{notice}</SuccessBanner>
      <ErrorBanner>{error}</ErrorBanner>
      {bookings.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-slate-500">You have no bookings yet.</p>}
      {bookings.map((b) => (
        <article key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div>
            <h3 className="font-semibold text-slate-900">{b.eventName}</h3>
            <p className="text-sm text-slate-500">{b.venue} · {formatDateTime(b.eventDateTime)}</p>
            <p className="mt-1 text-sm text-slate-600">
              {b.tickets} ticket(s) · {formatMoney(b.totalPrice)} · booked {formatDateTime(b.bookedAt)}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${b.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
              {b.status}
            </span>
            {b.canCancel && (
              <button onClick={() => cancel(b)} className="rounded-xl border border-rose-300 px-3 py-1.5 text-sm text-rose-600 hover:bg-rose-50">
                Cancel
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}