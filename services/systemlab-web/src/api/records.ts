import type { RecordKind } from '@shared/schemas/validation';
import { api } from '.';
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

/** Offline mode keeps the same documents in the browser. */
function local<T extends PracticeRecord>(kind: RecordKind): RecordCollection<T> {
  const key = `systemlab.records.${kind}`;
  const read = (): T[] => {
    try {
      return JSON.parse(localStorage.getItem(key) ?? '[]') as T[];
    } catch {
      return [];
    }
  };
  const write = (items: T[]) => localStorage.setItem(key, JSON.stringify(items));
  return {
    list: async () => read(),
    get: async (id) => read().find((item) => item.id === id) ?? null,
    put: async (item) => {
      const saved = { ...item, updatedAt: new Date().toISOString() };
      write([saved, ...read().filter((other) => other.id !== item.id)]);
      return saved;
    },
    remove: async (id) => write(read().filter((item) => item.id !== id)),
  };
}

export function recordCollection<T extends PracticeRecord>(kind: RecordKind): RecordCollection<T> {
  return api.mode === 'local' ? local<T>(kind) : remote<T>(kind);
}
