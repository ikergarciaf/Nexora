const TRIAL_LENGTH_MS = 14 * 24 * 60 * 60 * 1000;

/** Bounds for reporting activity during the existing 14-day trial. */
export function trialReportWindow(endsAt: Date | null, now: Date) {
  if (!endsAt || !Number.isFinite(endsAt.getTime()) || !Number.isFinite(now.getTime())) return null;
  const start = new Date(endsAt.getTime() - TRIAL_LENGTH_MS);
  const end = new Date(Math.min(endsAt.getTime(), now.getTime()));
  return end < start ? null : { start, end };
}
