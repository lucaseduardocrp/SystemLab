import type { NextFunction, Request, Response } from 'express';
import type { AppConfig } from '../config/app-config';

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '::1'];

function hostname(header: string): string | null {
  try {
    return new URL(`http://${header}`).hostname.replace(/^\[|\]$/g, '');
  } catch {
    return null;
  }
}

/**
 * The API has no authentication, so this limits who can drive it from a browser: the Host check stops
 * DNS rebinding and the Sec-Fetch-Site check stops other websites from sending state-changing requests.
 */
export function requestGuard(config: Pick<AppConfig, 'host' | 'allowedHosts' | 'apiToken'>) {
  const allowed = LOOPBACK_HOSTS.includes(config.host) ? [...LOOPBACK_HOSTS, ...config.allowedHosts] : config.allowedHosts;
  return (request: Request, response: Response, next: NextFunction): void => {
    const badHost = allowed.length > 0 && !allowed.includes(hostname(request.headers.host ?? '') ?? '');
    const crossSite = !['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers['sec-fetch-site'] === 'cross-site';
    // The desktop app sends a per-launch token so other programs on the machine cannot use its API.
    const badToken = Boolean(config.apiToken) && request.path.toLowerCase().startsWith('/api') && request.headers['x-api-token'] !== config.apiToken;
    if (!badHost && !crossSite && !badToken) return next();
    response.status(403).json({ error: { code: 'FORBIDDEN', message: badHost ? 'Host not allowed. Add it to ALLOWED_HOSTS.' : badToken ? 'Missing or invalid API token.' : 'Cross-site requests are not allowed.', details: null } });
  };
}
