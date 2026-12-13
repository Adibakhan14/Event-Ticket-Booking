import { useState } from 'react';
import { formatMoney } from '../lib/format';
import type { EventItem } from '../types';

interface Props {
  event: EventItem;
  busy: boolean;
  error: string;
  onConfirm: (tickets: number) => void;
  onClose: () => void;
}

export function BookDialog({ event, busy, error, onConfirm, onClose }: Props) {
  const [value, setValue] = useState('1');
  const count = Number(value);
  // Mirrors the backend rule: whole number, at least 1, no more than the seats available.
  const valid = value !== '' && Number.isInteger(count) && count >= 1 && count <= event.seatsAvailable;

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-xl font-semibold">{event.name}</h2>
        <p className="text-sm text-slate-500">{event.seatsAvailable} seats available</p>

        <label htmlFor="tickets" className="mt-5 block text-sm font-medium text-slate-700">Tickets</label>
        <input
          id="tickets" type="number" min={1} max={event.seatsAvailable} value={value}
          onChange={(e) => setValue(e.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
        />
        <p className="mt-4 text-slate-600">
          Total: <span data-testid="total" className="font-bold text-slate-900">{valid ? formatMoney(event.price * count) : '—'}</span>
        </p>

        {error && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-2 text-sm text-rose-700">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button onClick={onClose} className="flex-1 rounded-xl border border-slate-300 px-4 py-2 hover:bg-slate-50">Cancel</button>
          <button
            disabled={!valid || busy} onClick={() => onConfirm(count)}
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {busy ? 'Booking…' : 'Confirm booking'}
          </button>
        </div>
      </div>
    </div>
  );
}