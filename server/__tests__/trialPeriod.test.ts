import { describe, expect, it } from 'vitest';
import { trialReportWindow } from '../utils/trialPeriod';

describe('Periodo del informe de prueba', () => {
  const end = new Date('2026-02-15T12:00:00Z');
  it('limita el informe a la actividad transcurrida', () => {
    const window = trialReportWindow(end, new Date('2026-02-05T12:00:00Z'));
    expect(window?.start.toISOString()).toBe('2026-02-01T12:00:00.000Z');
    expect(window?.end.toISOString()).toBe('2026-02-05T12:00:00.000Z');
  });
  it('no incluye actividad posterior al fin de prueba', () => {
    expect(trialReportWindow(end, new Date('2026-03-01T00:00:00Z'))?.end).toEqual(end);
  });
  it('omite periodos ausentes o todavía no iniciados', () => {
    expect(trialReportWindow(null, end)).toBeNull();
    expect(trialReportWindow(end, new Date('2026-01-01T00:00:00Z'))).toBeNull();
  });
});
