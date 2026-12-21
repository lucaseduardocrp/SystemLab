import type { RecordKind } from '@shared/schemas/validation';
import { ApiError, request } from './httpClient';

export interface PracticeRecord { id: string; updatedAt: string }

export interface RecordCollection<T extends PracticeRecord> {
  list(): Promise<T[]>;
  get(id: string): Promise<T | null>;
  put(item: T): Promise<T>;
  remove(id: string): Promise<void>;
}

function remote<T extends PracticeRecord>(kind: RecordKind): RecordCollection<T> {
  const url = (id: string) => `/records/${kind}/${encodeURIComponent(id)}`;
  return {
    list: async () => (await request<{ items: T[] }>(`/records/${kind}`)).items,
    get: async (id) => {
      try {
        return (await request<{ item: T }>(url(id))).item;
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    put: async (item) => (await request<{ item: T }>(url(item.id), { method: 'PUT', body: JSON.stringify(item) })).item,
    remove: (id) => request<void>(url(id), { method: 'DELETE' }),
  };
}

export function recordCollection<T extends PracticeRecord>(kind: RecordKind): RecordCollection<T> {
  return remote<T>(kind);
}
