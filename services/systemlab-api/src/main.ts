import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { startServer } from './server';

const envFile = [resolve(process.cwd(), '.env'), resolve(process.cwd(), '../../.env')].find(existsSync);
if (envFile) process.loadEnvFile(envFile);
void startServer();
