import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventCard } from './EventCard';
import type { EventItem } from '../types';

const day = 86_400_000;
const make = (over: Partial<EventItem> = {}): EventItem => ({
  id: 1, code: 'A', name: 'Rock Night', venue: 'City Arena', category: 'concert',
  dateTime: new Date(Date.now() + day).toISOString(), price: 500, seatsAvailable: 5, ...over,
});

describe('EventCard', () => {
  it('shows the details and lets the user book an open event', async () => {
    const onBook = vi.fn();
    const event = make();
    render(<EventCard event={event} onBook={onBook} />);
    expect(screen.getByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('City Arena')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /book tickets/i }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables booking when sold out', () => {
    render(<EventCard event={make({ seatsAvailable: 0 })} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
  });

  it('disables booking when the event has started', () => {
    render(<EventCard event={make({ dateTime: new Date(Date.now() - day).toISOString() })} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: /already started/i })).toBeDisabled();
  });
});