import type { CheckResult, EnvironmentState, LabAttempt, LabDriver, LabEnvironmentRecord } from '@shared/lab/types';
import { request } from '../../api/httpClient';

export interface LabAuditEvent {
  id: string;
  environmentId: string | null;
  action: string;
  detail: Record<string, unknown>;
  at: string;
}

export interface NewEnvironment { labSlug: string; labVersion: number; driver: LabDriver; ramMb: number }
export interface EnvironmentUpdate { state?: EnvironmentState; completedMissions?: string[] }
export interface NewAttempt { environmentId: string; labSlug: string; score: number; results: CheckResult[]; report: string; startedAt: string; finishedAt: string; hintsUsed?: number; solutionsRevealed?: number }

const id = encodeURIComponent;
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) });

/** Records of the Cyber Lab kept by the local API. The machines themselves live in the window (see ./runtime). */
export const labApi = {
  /** Fails with 409 when another environment is live or the RAM quota is exceeded. */
  createEnvironment: async (input: NewEnvironment) => (await request<{ item: LabEnvironmentRecord }>('/labs/environments', post(input))).item,
  listEnvironments: async () => (await request<{ items: LabEnvironmentRecord[] }>('/labs/environments')).items,
  getEnvironment: async (environmentId: string) => (await request<{ item: LabEnvironmentRecord }>(`/labs/environments/${id(environmentId)}`)).item,
  updateEnvironment: async (environmentId: string, update: EnvironmentUpdate) =>
    (await request<{ item: LabEnvironmentRecord }>(`/labs/environments/${id(environmentId)}`, { method: 'PATCH', body: JSON.stringify(update) })).item,
  /** Marks the environment destroyed. Safe to call twice or with an unknown id. */
  destroyEnvironment: (environmentId: string) => request<void>(`/labs/environments/${id(environmentId)}`, { method: 'DELETE' }),
  /** Call once when the app starts: no machine survives the window, so every live record is closed. */
  reconcile: () => request<{ destroyed: number }>('/labs/environments/reconcile', post({})),
  /** One attempt per environment: saving again replaces it. */
  saveAttempt: async (attempt: NewAttempt) => (await request<{ item: LabAttempt }>('/labs/attempts', post(attempt))).item,
  listAttempts: async () => (await request<{ items: LabAttempt[] }>('/labs/attempts')).items,
  getAttempt: async (attemptId: string) => (await request<{ item: LabAttempt }>(`/labs/attempts/${id(attemptId)}`)).item,
  addAudit: async (event: { environmentId: string | null; action: string; detail?: Record<string, unknown> }) =>
    (await request<{ item: LabAuditEvent }>('/labs/audit', post(event))).item,
  listAudit: async () => (await request<{ items: LabAuditEvent[] }>('/labs/audit')).items,
};
