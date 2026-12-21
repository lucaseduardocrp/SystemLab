import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { EnvironmentState, LabAttempt, LabEnvironmentRecord } from '../../../shared/lab/types';
import { localized } from '../../../shared/i18n/locale';
import { AppError, notFound } from '../errors/app-error';
import { RecordStore } from '../persistence/record-store';
import type { AuditInput, EnvironmentUpdateInput, NewAttemptInput, NewEnvironmentInput } from './labs.schemas';

/** `maxRamMb` bounds the built-in driver; QEMU labs run real 64-bit stacks and need more. */
export const LAB_QUOTA = { maxLiveEnvironments: 1, maxRamMb: 1024, maxQemuRamMb: 6144 } as const;
const AUDIT_LIMIT = 200;

const ENVIRONMENT = 'lab-environment';
const ATTEMPT = 'lab-attempt';
const AUDIT = 'lab-audit';

const TRANSITIONS: Record<EnvironmentState, readonly EnvironmentState[]> = {
  creating: ['running', 'failed', 'destroyed'],
  running: ['resetting', 'failed', 'destroyed'],
  resetting: ['running', 'failed', 'destroyed'],
  failed: ['destroyed'],
  destroyed: [],
};

const isLive = (environment: LabEnvironmentRecord) => ['creating', 'running', 'resetting'].includes(environment.state);

export interface LabAuditEvent { id: string; environmentId: string | null; action: string; detail: Record<string, unknown>; at: string }

/** Records and quotas of the Cyber Lab. The machines run in the window, so this is the bookkeeping side only. */
@Injectable()
export class LabsService {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly store: RecordStore) {}

  /** Writes that read first run one at a time, so two requests cannot both pass the quota. */
  private exclusive<T>(task: () => Promise<T>): Promise<T> {
    const result = this.queue.then(task, task);
    this.queue = result.catch(() => undefined);
    return result;
  }

  listEnvironments(): Promise<LabEnvironmentRecord[]> {
    return this.store.list<LabEnvironmentRecord>(ENVIRONMENT);
  }

  async getEnvironment(id: string): Promise<LabEnvironmentRecord> {
    const environment = await this.store.read<LabEnvironmentRecord>(ENVIRONMENT, id);
    if (!environment) throw notFound('Environment', id);
    return environment;
  }

  createEnvironment(input: NewEnvironmentInput): Promise<LabEnvironmentRecord> {
    return this.exclusive(async () => {
      const live = (await this.listEnvironments()).filter(isLive);
      if (live.length >= LAB_QUOTA.maxLiveEnvironments) {
        await this.audit({ environmentId: null, action: 'quota.denied', detail: { reason: 'environments', labSlug: input.labSlug } });
        throw new AppError(409, 'CONFLICT', localized('Já existe um laboratório ativo. Destrua-o antes de criar outro.', 'A lab is already live. Destroy it before creating another.'), { environmentId: live[0].id });
      }
      const maxRamMb = input.driver === 'qemu' ? LAB_QUOTA.maxQemuRamMb : LAB_QUOTA.maxRamMb;
      if (input.ramMb > maxRamMb) {
        await this.audit({ environmentId: null, action: 'quota.denied', detail: { reason: 'ram', labSlug: input.labSlug, ramMb: input.ramMb } });
        throw new AppError(409, 'CONFLICT', localized(`O laboratório pede ${input.ramMb} MB de RAM; o limite é ${maxRamMb} MB.`, `The lab needs ${input.ramMb} MB of RAM; the limit is ${maxRamMb} MB.`));
      }
      const now = new Date().toISOString();
      const environment: LabEnvironmentRecord = { id: randomUUID(), ...input, state: 'creating', createdAt: now, updatedAt: now, completedMissions: [] };
      await this.store.write(ENVIRONMENT, environment.id, environment);
      await this.audit({ environmentId: environment.id, action: 'environment.created', detail: { labSlug: input.labSlug, ramMb: input.ramMb } });
      return environment;
    });
  }

  updateEnvironment(id: string, update: EnvironmentUpdateInput): Promise<LabEnvironmentRecord> {
    return this.exclusive(async () => {
      const environment = await this.getEnvironment(id);
      const next = update.state ?? environment.state;
      if (next !== environment.state && !TRANSITIONS[environment.state].includes(next)) {
        throw new AppError(409, 'CONFLICT', localized(`O ambiente não pode passar de '${environment.state}' para '${next}'.`, `The environment cannot go from '${environment.state}' to '${next}'.`));
      }
      const saved = await this.store.write<LabEnvironmentRecord>(ENVIRONMENT, id, {
        ...environment,
        state: next,
        completedMissions: update.completedMissions ? [...new Set(update.completedMissions)] : environment.completedMissions,
        updatedAt: new Date().toISOString(),
      });
      if (next !== environment.state) await this.audit({ environmentId: id, action: `environment.${next}`, detail: { from: environment.state } });
      return saved;
    });
  }

  private async close(environment: LabEnvironmentRecord, action: string): Promise<void> {
    await this.store.write<LabEnvironmentRecord>(ENVIRONMENT, environment.id, { ...environment, state: 'destroyed', updatedAt: new Date().toISOString() });
    await this.audit({ environmentId: environment.id, action, detail: { from: environment.state } });
  }

  /** Idempotent: an unknown or already destroyed environment is not an error. The record stays as history. */
  destroyEnvironment(id: string): Promise<void> {
    return this.exclusive(async () => {
      const environment = await this.store.read<LabEnvironmentRecord>(ENVIRONMENT, id);
      if (environment && environment.state !== 'destroyed') await this.close(environment, 'environment.destroyed');
    });
  }

  reconcile(): Promise<{ destroyed: number }> {
    return this.exclusive(async () => {
      const orphans = (await this.listEnvironments()).filter((environment) => environment.state !== 'destroyed');
      for (const environment of orphans) await this.close(environment, 'environment.reconciled');
      return { destroyed: orphans.length };
    });
  }

  /** The attempt shares its environment's id, so finishing twice replaces it instead of duplicating. */
  async saveAttempt(input: NewAttemptInput): Promise<LabAttempt> {
    const environment = await this.getEnvironment(input.environmentId);
    if (environment.labSlug !== input.labSlug) {
      throw new AppError(400, 'BAD_REQUEST', localized('A tentativa não é do laboratório deste ambiente.', 'The attempt does not match the lab of this environment.'));
    }
    const attempt: LabAttempt = { id: input.environmentId, ...input };
    await this.store.write(ATTEMPT, attempt.id, attempt);
    await this.audit({ environmentId: environment.id, action: 'attempt.saved', detail: { labSlug: attempt.labSlug, score: attempt.score } });
    return attempt;
  }

  listAttempts(): Promise<LabAttempt[]> {
    return this.store.list<LabAttempt>(ATTEMPT);
  }

  async getAttempt(id: string): Promise<LabAttempt> {
    const attempt = await this.store.read<LabAttempt>(ATTEMPT, id);
    if (!attempt) throw notFound('Attempt', id);
    return attempt;
  }

  async audit(input: AuditInput): Promise<LabAuditEvent> {
    const event: LabAuditEvent = { id: randomUUID(), environmentId: input.environmentId, action: input.action, detail: input.detail ?? {}, at: new Date().toISOString() };
    return this.store.write(AUDIT, event.id, event);
  }

  async listAudit(): Promise<LabAuditEvent[]> {
    return (await this.store.list<LabAuditEvent>(AUDIT)).slice(0, AUDIT_LIMIT);
  }
}
