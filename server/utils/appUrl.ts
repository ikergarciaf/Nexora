export function getAppUrl(): string | null {
  const configuredUrl = process.env.APP_URL;
  const rawUrl = configuredUrl || (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  if (!rawUrl) return null;

  try {
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    if (process.env.NODE_ENV === 'production' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}
