import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BookDialog } from './BookDialog';
import type { EventItem } from '../types';

const event: EventItem = {
  id: 1, code: 'A', name: 'Rock Night', venue: 'City Arena', category: 'concert',
  dateTime: new Date(Date.now() + 86_400_000).toISOString(), price: 500, seatsAvailable: 4,
};

const setup = () => {
  const onConfirm = vi.fn();
  render(<BookDialog event={event} onConfirm={onConfirm} onClose={vi.fn()} busy={false} error="" />);
  return { onConfirm, input: screen.getByLabelText(/tickets/i), confirm: screen.getByRole('button', { name: /confirm/i }) };
};

const typeTickets = async (input: HTMLElement, value: string) => {
  await userEvent.clear(input);
  await userEvent.type(input, value);
};

describe('BookDialog', () => {
  it('starts with one ticket and shows its price', () => {
    setup();
    expect(screen.getByTestId('total')).toHaveTextContent('500');
  });

  it('updates the total and confirms with the chosen count', async () => {
    const { input, confirm, onConfirm } = setup();
    await typeTickets(input, '3');
    expect(screen.getByTestId('total')).toHaveTextContent('1,500');
    await userEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith(3);
  });

  it.each(['0', '5', '1.5'])('disables confirm for invalid count %s', async (value) => {
    const { input, confirm, onConfirm } = setup();
    await typeTickets(input, value);
    expect(confirm).toBeDisabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows a server error', () => {
    render(<BookDialog event={event} onConfirm={vi.fn()} onClose={vi.fn()} busy={false} error="Event sold out" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Event sold out');
  });
});