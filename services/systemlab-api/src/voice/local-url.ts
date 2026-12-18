/** The origin of a service on this computer, or '' when the address is anything else. */
export function localServiceUrl(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const url = new URL(raw.trim());
    const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]';
    return url.protocol === 'http:' && local && !url.username && !url.password ? url.origin : '';
  } catch {
    return '';
  }
}
