import type { AppConfig } from '../config/app-config';

export interface Database {
  query(text: string, values: unknown[]): Promise<{ rows: unknown[] }>;
  close(): Promise<void>;
}

/** PostgreSQL compiled to WebAssembly, running inside this process and stored in a local folder. */
async function embedded(directory: string): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = await PGlite.create(directory);
  return { query: (text, values) => db.query(text, values), close: () => db.close() };
}

export async function openDatabase(config: AppConfig): Promise<Database> {
  return embedded(config.databaseDir);
}
