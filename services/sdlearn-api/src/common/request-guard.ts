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
export function requestGuard(config: Pick<AppConfig, 'host' | 'allowedHosts'>) {
  const allowed = LOOPBACK_HOSTS.includes(config.host) ? [...LOOPBACK_HOSTS, ...config.allowedHosts] : config.allowedHosts;
  return (request: Request, response: Response, next: NextFunction): void => {
    const badHost = allowed.length > 0 && !allowed.includes(hostname(request.headers.host ?? '') ?? '');
    const crossSite = !['GET', 'HEAD', 'OPTIONS'].includes(request.method) && request.headers['sec-fetch-site'] === 'cross-site';
    if (!badHost && !crossSite) return next();
    response.status(403).json({ error: { code: 'FORBIDDEN', message: badHost ? 'Host not allowed. Add it to ALLOWED_HOSTS.' : 'Cross-site requests are not allowed.', details: null } });
  };
}
