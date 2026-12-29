/** UTC bounds of the clinic's current calendar day, including DST changes. */
export function clinicDayBounds(now: Date, timeZone: string): { from: string; to: string } {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const key = (instant: number) => {
    const parts = formatter.formatToParts(new Date(instant));
    const part = (type: string) => parts.find(item => item.type === type)?.value || '';
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
  const today = key(now.getTime());
  const midnightUtc = Date.parse(`${today}T00:00:00Z`);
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
    from: new Date(firstInstant(today)).toISOString(),
    to: new Date(firstInstant(tomorrow) - 1).toISOString(),
  };
}
