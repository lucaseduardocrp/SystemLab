import { DefaultAzureCredential } from '@azure/identity';
import { Pool, type PoolConfig } from 'pg';
import type { AppConfig } from '../config/app-config';

export interface Database {
  query(text: string, values: unknown[]): Promise<{ rows: unknown[] }>;
  close(): Promise<void>;
}

function fromPool(pool: Pool): Database {
  return { query: (text, values) => pool.query(text, values), close: () => pool.end() };
}

/** PostgreSQL compiled to WebAssembly, running inside this process and stored in a local folder. */
async function embedded(directory: string): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = await PGlite.create(directory);
  return { query: (text, values) => db.query(text, values), close: () => db.close() };
}

function managedIdentity(config: AppConfig): Database {
  const credential = new DefaultAzureCredential();
  const poolConfig: PoolConfig = {
    host: config.databaseHost,
    database: config.databaseName,
    user: config.databaseUser,
    port: 5432,
    ssl: { rejectUnauthorized: true },
    max: 10,
    idleTimeoutMillis: 30000,
    password: async () => {
      const token = await credential.getToken('https://ossrdbms-aad.database.windows.net/.default');
      if (!token) throw new Error('Managed identity did not return a PostgreSQL access token.');
      return token.token;
    },
  };
  return fromPool(new Pool(poolConfig));
}

export async function openDatabase(config: AppConfig): Promise<Database> {
  if (config.databaseDir) return embedded(config.databaseDir);
  if (config.environment !== 'Development') return managedIdentity(config);
  return fromPool(new Pool({ connectionString: config.databaseUrl, max: 10, idleTimeoutMillis: 30000 }));
}
