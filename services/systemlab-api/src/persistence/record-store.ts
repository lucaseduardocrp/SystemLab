import { Injectable } from '@nestjs/common';
import { localized } from '../../../shared/i18n/locale';
import { currentUser } from '../auth/request-context';
import { AppError } from '../errors/app-error';
import { PostgresService } from './postgres.service';

/**
 * Typed JSONB document store keyed by (kind, id). Every call is scoped to the signed-in user of the current
 * request (`systemlab_user_records`, which cascades when the user is removed). The few documents that belong to the
 * installation and not to a person (the GitHub sign-in setup) use the `*Global` methods.
 */
@Injectable()
export class RecordStore {
  constructor(private readonly db: PostgresService) {}

  private owner(): string {
    const user = currentUser();
    if (!user) throw new AppError(401, 'UNAUTHORIZED', localized('Entre com o GitHub para continuar.', 'Sign in with GitHub to continue.'));
    return user.id;
  }

  async read<T>(kind: string, id: string): Promise<T | null> {
    const result = await this.db.query<{ payload: T }>('SELECT payload FROM systemlab_user_records WHERE user_id = $1 AND kind = $2 AND id = $3', [this.owner(), kind, id]);
    return result.rows[0]?.payload ?? null;
  }

  async list<T>(kind: string): Promise<T[]> {
    const result = await this.db.query<{ payload: T }>('SELECT payload FROM systemlab_user_records WHERE user_id = $1 AND kind = $2 ORDER BY updated_at DESC', [this.owner(), kind]);
    return result.rows.map((row) => row.payload);
  }

  async write<T>(kind: string, id: string, payload: T): Promise<T> {
    await this.db.query('INSERT INTO systemlab_user_records (user_id, kind, id, payload) VALUES ($1, $2, $3, $4::jsonb) ON CONFLICT (user_id, kind, id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = now()', [this.owner(), kind, id, JSON.stringify(payload)]);
    return payload;
  }

  async remove(kind: string, id: string): Promise<void> {
    await this.db.query('DELETE FROM systemlab_user_records WHERE user_id = $1 AND kind = $2 AND id = $3', [this.owner(), kind, id]);
  }

  /** Removes a session together with the chaos runs and evaluations that belong to it. */
  async removeSession(id: string): Promise<void> {
    await this.db.query("DELETE FROM systemlab_user_records WHERE user_id = $1 AND ((kind = 'session' AND id = $2) OR (kind IN ('chaos-run', 'evaluation') AND payload->>'sessionId' = $2))", [this.owner(), id]);
  }

  async readGlobal<T>(kind: string, id: string): Promise<T | null> {
    const result = await this.db.query<{ payload: T }>('SELECT payload FROM systemlab_records WHERE kind = $1 AND id = $2', [kind, id]);
    return result.rows[0]?.payload ?? null;
  }

  async writeGlobal<T>(kind: string, id: string, payload: T): Promise<T> {
    await this.db.query('INSERT INTO systemlab_records (kind, id, payload) VALUES ($1, $2, $3::jsonb) ON CONFLICT (kind, id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = now()', [kind, id, JSON.stringify(payload)]);
    return payload;
  }
}
