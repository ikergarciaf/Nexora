import { describe, expect, it } from 'vitest';
import { clinicDayBounds } from '../../utils/clinicDay';

describe('Límites del día de la clínica', () => {
  it('respeta el cambio de hora de primavera', () => {
    expect(clinicDayBounds(new Date('2026-03-29T12:00:00Z'), 'Europe/Madrid')).toEqual({
      from: '2026-03-28T23:00:00.000Z',
      to: '2026-03-29T21:59:59.999Z',
    });
  });
  it('respeta el cambio de hora de otoño', () => {
    expect(clinicDayBounds(new Date('2026-10-25T12:00:00Z'), 'Europe/Madrid')).toEqual({
      from: '2026-10-24T22:00:00.000Z',
      to: '2026-10-25T22:59:59.999Z',
    });
  });
});
