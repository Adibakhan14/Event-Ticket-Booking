import { eventStatus } from './eventStatus';

const future = new Date(Date.now() + 86_400_000).toISOString();
const past = new Date(Date.now() - 86_400_000).toISOString();

describe('eventStatus', () => {
  it('is open when upcoming with seats', () =>
    expect(eventStatus({ dateTime: future, seatsAvailable: 3 })).toBe('open'));
  it('is sold-out when upcoming with no seats', () =>
    expect(eventStatus({ dateTime: future, seatsAvailable: 0 })).toBe('sold-out'));
  it('is started once the date has passed', () =>
    expect(eventStatus({ dateTime: past, seatsAvailable: 3 })).toBe('started'));
  it('reports started before sold-out', () =>
    expect(eventStatus({ dateTime: past, seatsAvailable: 0 })).toBe('started'));
});