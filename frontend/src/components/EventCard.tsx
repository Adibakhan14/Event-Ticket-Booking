import { eventStatus } from '../lib/eventStatus';
import { formatDateTime, formatMoney } from '../lib/format';
import type { EventItem } from '../types';

const LABEL = { open: 'Book tickets', 'sold-out': 'Sold out', started: 'Already started' } as const;

export function EventCard({ event, onBook }: { event: EventItem; onBook: (e: EventItem) => void }) {
  const status = eventStatus(event);
  return (
    <article className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg">
      <span className="w-fit rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium capitalize text-indigo-700">
        {event.category}
      </span>
      <h3 className="mt-3 text-lg font-semibold text-slate-900">{event.name}</h3>
      <p className="text-sm text-slate-500">{event.venue}</p>
      <p className="mt-1 text-sm text-slate-600">{formatDateTime(event.dateTime)}</p>
      <div className="mt-4 flex items-end justify-between">
        <p className="text-xl font-bold text-slate-900">{formatMoney(event.price)}</p>
        <p className={`text-sm ${event.seatsAvailable < 10 ? 'text-rose-600' : 'text-slate-500'}`}>
          {event.seatsAvailable} seats left
        </p>
      </div>
      <button
        disabled={status !== 'open'}
        onClick={() => onBook(event)}
        className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
      >
        {LABEL[status]}
      </button>
    </article>
  );
}