import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/app-config';
import { openDatabase, type Database } from './database-provider';

@Injectable()
export class PostgresService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PostgresService.name);
  private db!: Database;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async query<Row = Record<string, unknown>>(text: string, values: readonly unknown[] = []): Promise<{ rows: Row[] }> {
    return await this.db.query(text, [...values]) as { rows: Row[] };
  }

  async onModuleInit(): Promise<void> {
    this.db = await openDatabase(this.config);
    await this.query(`
      CREATE TABLE IF NOT EXISTS systemlab_records (
        kind text NOT NULL,
        id text NOT NULL,
        payload jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now(),
        PRIMARY KEY (kind, id)
      )
    `);
    await this.query('CREATE INDEX IF NOT EXISTS systemlab_records_updated_idx ON systemlab_records (kind, updated_at DESC)');
    const encoding = await this.query<{ server_encoding: string }>('SHOW server_encoding');
    if (encoding.rows[0]?.server_encoding !== 'UTF8') {
      this.logger.warn(`Database encoding is ${encoding.rows[0]?.server_encoding}; SystemLab stores Unicode text and requires a UTF8 database.`);
    }
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.db.close();
  }
}
