export function clinicDateKey(now: Date, timeZone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const parts = formatter.formatToParts(now);
  const part = (type: string) => parts.find(item => item.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** UTC bounds of a clinic calendar day, including DST changes. */
export function clinicDateBounds(day: string, timeZone: string): { from: string; to: string } {
  const midnightUtc = Date.parse(`${day}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(midnightUtc) ||
      new Date(midnightUtc).toISOString().slice(0, 10) !== day) throw new Error('Fecha inválida');
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const key = (instant: number) => {
    const parts = formatter.formatToParts(new Date(instant));
    const part = (type: string) => parts.find(item => item.type === type)?.value || '';
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  const firstInstant = (target: string) => {
    let low = midnightUtc - 36 * 3600000;
    let high = midnightUtc + 60 * 3600000;
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (key(mid) < target) low = mid;
      else high = mid;
    }
    return high;
  };
  const tomorrow = new Date(midnightUtc + 86400000).toISOString().slice(0, 10);
  return {
    from: new Date(firstInstant(day)).toISOString(),
    to: new Date(firstInstant(tomorrow) - 1).toISOString(),
  };
}

export function clinicDayBounds(now: Date, timeZone: string) {
  return clinicDateBounds(clinicDateKey(now, timeZone), timeZone);
}
