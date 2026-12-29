import { describe, expect, it } from 'vitest';
import { getZonedDayBounds } from '../routes/public.ts';

describe('public booking local-day boundaries', () => {
  it('keeps the closing time on the selected day during winter time', () => {
    const bounds = getZonedDayBounds('2027-01-15', 'Europe/Madrid');

    expect(bounds?.dayStart.toISOString()).toBe('2027-01-15T08:00:00.000Z');
    expect(bounds?.dayEnd.toISOString()).toBe('2027-01-15T19:00:00.000Z');
  });

  it('uses the correct offset during summer time', () => {
    const bounds = getZonedDayBounds('2027-07-15', 'Europe/Madrid');

    expect(bounds?.dayStart.toISOString()).toBe('2027-07-15T07:00:00.000Z');
    expect(bounds?.dayEnd.toISOString()).toBe('2027-07-15T18:00:00.000Z');
  });

  it('rejects invalid calendar dates', () => {
    expect(getZonedDayBounds('2027-02-30', 'Europe/Madrid')).toBeNull();
    expect(getZonedDayBounds('15-01-2027', 'Europe/Madrid')).toBeNull();
  });
});
