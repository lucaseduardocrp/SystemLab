import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { localized } from '../../../shared/i18n/locale';
import { APP_CONFIG, type AppConfig } from '../config/app-config';
import { AppError } from '../errors/app-error';
import { PostgresService } from '../persistence/postgres.service';
import { RecordStore } from '../persistence/record-store';
import type { AuthUser } from './request-context';

export const SESSION_COOKIE = 'systemlab_session';
const SESSION_DAYS = 30;
const MAX_PENDING_FLOWS = 20;

interface UserRow { id: string; github_id: string; login: string; name: string | null; avatar_url: string | null }
interface GitHubProfile { id: number; login: string; name: string | null; avatar_url: string | null }
interface Flow { deviceCode: string; clientId: string; intervalMs: number; expiresAt: number; nextPollAt: number }

export interface DeviceFlowStart { flowId: string; userCode: string; verificationUri: string; expiresIn: number; interval: number }
export type PollResult =
  | { status: 'pending' | 'slow_down' | 'expired' | 'denied' }
  | { status: 'ok'; user: AuthUser; token: string; maxAgeSeconds: number };

const hash = (token: string): string => createHash('sha256').update(token).digest('hex');
const toUser = (row: UserRow): AuthUser => ({ id: row.id, githubId: row.github_id, login: row.login, name: row.name, avatarUrl: row.avatar_url });

const unavailable = (pt: string, en: string) => new AppError(503, 'SERVICE_UNAVAILABLE', localized(pt, en));

/**
 * Sign-in with GitHub through the OAuth Device Flow: the app shows a code, the person approves it on github.com,
 * and the app asks GitHub who they are. It needs only the public client ID (no secret and no redirect address),
 * which is what a program that runs on someone's computer can keep safe. The GitHub token is used once, to read the
 * profile, and thrown away; the app keeps its own session.
 */
@Injectable()
export class AuthService {
  private readonly flows = new Map<string, Flow>();

  constructor(private readonly db: PostgresService, private readonly store: RecordStore, @Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async clientId(): Promise<string | undefined> {
    if (this.config.githubClientId) return this.config.githubClientId;
    return (await this.store.readGlobal<{ clientId: string }>('auth-config', 'github'))?.clientId;
  }

  async status(): Promise<{ configured: boolean; clientIdSource: 'environment' | 'saved' | null }> {
    if (this.config.githubClientId) return { configured: true, clientIdSource: 'environment' };
    return { configured: Boolean(await this.clientId()), clientIdSource: (await this.clientId()) ? 'saved' : null };
  }

  async hasUsers(): Promise<boolean> {
    return (await this.db.query('SELECT 1 FROM systemlab_users LIMIT 1')).rows.length > 0;
  }

  async saveClientId(clientId: string): Promise<void> {
    if (this.config.githubClientId) throw new AppError(409, 'CONFLICT', localized('O Client ID vem do ambiente (GITHUB_CLIENT_ID).', 'The Client ID comes from the environment (GITHUB_CLIENT_ID).'));
    await this.store.writeGlobal('auth-config', 'github', { clientId });
  }

  private async github<T>(url: string, init: RequestInit): Promise<T> {
    let response: Response;
    try {
      response = await fetch(url, { ...init, headers: { Accept: 'application/json', 'User-Agent': 'SystemLab', ...init.headers }, signal: AbortSignal.timeout(15_000) });
    } catch {
      throw unavailable('Não foi possível falar com o GitHub. Verifique a conexão.', 'Could not reach GitHub. Check the connection.');
    }
    if (!response.ok && response.status >= 500) throw unavailable('O GitHub está indisponível agora.', 'GitHub is unavailable right now.');
    return await response.json() as T;
  }

  async startDeviceFlow(): Promise<DeviceFlowStart> {
    const clientId = await this.clientId();
    if (!clientId) throw new AppError(409, 'CONFLICT', localized('Informe o Client ID do app OAuth do GitHub primeiro.', 'Enter the GitHub OAuth app Client ID first.'));
    const now = Date.now();
    for (const [id, flow] of this.flows) if (flow.expiresAt < now) this.flows.delete(id);
    if (this.flows.size >= MAX_PENDING_FLOWS) throw new AppError(429, 'BAD_REQUEST', localized('Muitas tentativas de login abertas. Aguarde um momento.', 'Too many sign-ins in progress. Wait a moment.'));
    const body = await this.github<{ device_code?: string; user_code?: string; verification_uri?: string; expires_in?: number; interval?: number; error?: string; error_description?: string }>(
      `${this.config.githubUrl}/login/device/code`,
      { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: clientId, scope: 'read:user' }) },
    );
    if (!body.device_code || !body.user_code || !body.verification_uri) {
      const reason = body.error_description ?? body.error ?? 'unexpected answer';
      throw new AppError(502, 'SERVICE_UNAVAILABLE', localized(`O GitHub recusou o login: ${reason}. Confira o Client ID e se o Device Flow está ativo no app OAuth.`, `GitHub refused the sign-in: ${reason}. Check the Client ID and that Device Flow is enabled on the OAuth app.`));
    }
    const interval = Math.max(1, body.interval ?? 5);
    const expiresIn = body.expires_in ?? 900;
    const flowId = randomUUID();
    this.flows.set(flowId, { deviceCode: body.device_code, clientId, intervalMs: interval * 1000, expiresAt: now + expiresIn * 1000, nextPollAt: now + interval * 1000 });
    return { flowId, userCode: body.user_code, verificationUri: body.verification_uri, expiresIn, interval };
  }

  async poll(flowId: string): Promise<PollResult> {
    const flow = this.flows.get(flowId);
    if (!flow || flow.expiresAt < Date.now()) {
      this.flows.delete(flowId);
      return { status: 'expired' };
    }
    // Asking GitHub faster than it allows only earns a slow_down: answer "pending" without asking.
    if (Date.now() < flow.nextPollAt - 250) return { status: 'pending' };
    flow.nextPollAt = Date.now() + flow.intervalMs;
    const answer = await this.github<{ access_token?: string; error?: string; interval?: number }>(
      `${this.config.githubUrl}/login/oauth/access_token`,
      { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: flow.clientId, device_code: flow.deviceCode, grant_type: 'urn:ietf:params:oauth:grant-type:device_code' }) },
    );
    if (!answer.access_token) {
      switch (answer.error) {
        case 'authorization_pending': return { status: 'pending' };
        case 'slow_down':
          flow.intervalMs = (answer.interval ?? flow.intervalMs / 1000 + 5) * 1000;
          flow.nextPollAt = Date.now() + flow.intervalMs;
          return { status: 'slow_down' };
        case 'access_denied':
          this.flows.delete(flowId);
          return { status: 'denied' };
        default:
          this.flows.delete(flowId);
          return { status: 'expired' };
      }
    }
    this.flows.delete(flowId);
    const profile = await this.github<GitHubProfile & { message?: string }>(`${this.config.githubApiUrl}/user`, { headers: { Authorization: `Bearer ${answer.access_token}`, 'X-GitHub-Api-Version': '2022-11-28' } });
    if (typeof profile.id !== 'number' || !profile.login) throw unavailable('O GitHub não devolveu o perfil.', 'GitHub did not return the profile.');
    const user = await this.upsertUser(profile);
    return { status: 'ok', user, ...(await this.createSession(user.id)) };
  }

  private async upsertUser(profile: GitHubProfile): Promise<AuthUser> {
    const { rows } = await this.db.query<UserRow>(
      `INSERT INTO systemlab_users (github_id, login, name, avatar_url) VALUES ($1, $2, $3, $4)
       ON CONFLICT (github_id) DO UPDATE SET login = EXCLUDED.login, name = EXCLUDED.name, avatar_url = EXCLUDED.avatar_url, last_login_at = now()
       RETURNING id, github_id::text, login, name, avatar_url`,
      [profile.id, profile.login, profile.name, profile.avatar_url],
    );
    const user = toUser(rows[0]);
    await this.claimLegacyRecords(user.id);
    return user;
  }

  /**
   * Documents saved before there were accounts have no owner. They belong to the first person who signs in on
   * this installation (it was their single-user data); later accounts start empty.
   */
  private async claimLegacyRecords(userId: string): Promise<void> {
    const { rows } = await this.db.query<{ count: string }>('SELECT count(*)::text AS count FROM systemlab_users');
    if (rows[0]?.count !== '1') return;
    await this.db.query("INSERT INTO systemlab_user_records (user_id, kind, id, payload, updated_at) SELECT $1, kind, id, payload, updated_at FROM systemlab_records WHERE kind <> 'auth-config' ON CONFLICT DO NOTHING", [userId]);
    await this.db.query("DELETE FROM systemlab_records WHERE kind <> 'auth-config'");
  }

  private async createSession(userId: string): Promise<{ token: string; maxAgeSeconds: number }> {
    const token = randomBytes(32).toString('hex');
    const maxAgeSeconds = SESSION_DAYS * 86400;
    await this.db.query('INSERT INTO systemlab_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, now() + ($3 || \' seconds\')::interval)', [hash(token), userId, String(maxAgeSeconds)]);
    await this.db.query('DELETE FROM systemlab_sessions WHERE expires_at < now()');
    return { token, maxAgeSeconds };
  }

  async userForToken(token: string | undefined): Promise<AuthUser | undefined> {
    if (!token || !/^[0-9a-f]{64}$/.test(token)) return undefined;
    const { rows } = await this.db.query<UserRow>(
      `SELECT u.id, u.github_id::text, u.login, u.name, u.avatar_url FROM systemlab_sessions s JOIN systemlab_users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()`,
      [hash(token)],
    );
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async signOut(token: string | undefined): Promise<void> {
    if (token) await this.db.query('DELETE FROM systemlab_sessions WHERE token_hash = $1', [hash(token)]);
  }

  /** Removes the account and, through the foreign keys, everything that belongs to it. */
  async deleteAccount(userId: string): Promise<void> {
    await this.db.query('DELETE FROM systemlab_users WHERE id = $1', [userId]);
  }
}

export function readCookie(header: string | undefined, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return value.join('=');
  }
  return undefined;
}
