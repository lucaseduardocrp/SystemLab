import { resolve } from 'node:path';
import { z } from 'zod';

const optionalUrl = z.preprocess((value) => value === '' ? undefined : value, z.string().url().optional());
const optionalSetting = z.preprocess((value) => value === '' ? undefined : value, z.string().optional());
const environmentSchema = z.object({
  APP_ENV: z.string().default('Production'),
  HOST: optionalSetting,
  ALLOWED_HOSTS: optionalSetting,
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_DIR: z.string().min(1, 'DATABASE_DIR is required: the desktop app keeps its data in a local folder.'),
  API_TOKEN: optionalSetting,
  JUDGE_PROVIDER: z.preprocess((value) => value === '' ? undefined : value, z.enum(['azure-openai', 'openai', 'none']).optional()),
  AZURE_OPENAI_ENDPOINT: optionalUrl,
  AZURE_OPENAI_DEPLOYMENT: optionalSetting,
  AZURE_OPENAI_API_KEY: optionalSetting,
  AZURE_OPENAI_API_VERSION: z.string().default('2024-10-21'),
  OPENAI_API_KEY: optionalSetting,
  OPENAI_BASE_URL: z.preprocess((value) => value === '' ? undefined : value, z.string().url().default('https://api.openai.com/v1')),
  OPENAI_MODEL: z.preprocess((value) => value === '' ? undefined : value, z.string().default('gpt-4.1-mini')),
  ANTHROPIC_API_KEY: optionalSetting,
  GEMINI_API_KEY: optionalSetting,
  XAI_API_KEY: optionalSetting,
  OLLAMA_BASE_URL: optionalUrl,
  SECRETS_KEY: optionalSetting,
  HUB_INDEX_URL: optionalSetting,
  VOICE_TTS_URL: optionalUrl,
  VOICE_STT_URL: optionalUrl,
  GITHUB_CLIENT_ID: optionalSetting,
  GITHUB_URL: z.preprocess((value) => value === '' ? undefined : value, z.string().url().default('https://github.com')),
  GITHUB_API_URL: z.preprocess((value) => value === '' ? undefined : value, z.string().url().default('https://api.github.com')),
});

export interface AppConfig {
  environment: string;
  port: number;
  /** Interface the API listens on. */
  host: string;
  /** Extra Host header names accepted, lowercase. */
  allowedHosts: string[];
  /** Folder of the embedded PostgreSQL. */
  databaseDir: string;
  /** When set, every API request must send it in the x-api-token header. */
  apiToken?: string;
  judgeProvider?: 'azure-openai' | 'openai' | 'none';
  azureOpenAiEndpoint?: string;
  azureOpenAiDeployment?: string;
  azureOpenAiApiKey?: string;
  azureOpenAiApiVersion: string;
  openAiApiKey?: string;
  openAiBaseUrl?: string;
  openAiModel?: string;
  anthropicApiKey?: string;
  geminiApiKey?: string;
  xaiApiKey?: string;
  ollamaBaseUrl?: string;
  /** Encrypts provider API keys saved from the settings page. */
  secretsKey?: string;
  /** Hub index location (https URL or file path). Defaults to the hub/ folder in this repository. */
  hubIndexUrl: string;
  /** Set by the desktop app, which runs the voice services itself; they win over the saved addresses. */
  voiceTtsUrl?: string;
  voiceSttUrl?: string;
  /** Client ID of the GitHub OAuth app used to sign in (Device Flow: no secret, no redirect). It can also be saved from the sign-in screen. */
  githubClientId?: string;
  githubUrl: string;
  githubApiUrl: string;
}

export const APP_CONFIG = Symbol('APP_CONFIG');

export function loadConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = environmentSchema.safeParse(environment);
  if (!parsed.success) {
    throw new Error(`Invalid application configuration: ${parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`);
  }
  const values = parsed.data;
  return {
    environment: values.APP_ENV,
    port: values.PORT,
    host: values.HOST ?? (values.APP_ENV === 'Development' ? '127.0.0.1' : '0.0.0.0'),
    allowedHosts: (values.ALLOWED_HOSTS ?? '').split(',').map((item) => item.trim().toLowerCase()).filter(Boolean),
    databaseDir: values.DATABASE_DIR,
    apiToken: values.API_TOKEN,
    judgeProvider: values.JUDGE_PROVIDER,
    azureOpenAiEndpoint: values.AZURE_OPENAI_ENDPOINT,
    azureOpenAiDeployment: values.AZURE_OPENAI_DEPLOYMENT,
    azureOpenAiApiKey: values.AZURE_OPENAI_API_KEY,
    azureOpenAiApiVersion: values.AZURE_OPENAI_API_VERSION,
    openAiApiKey: values.OPENAI_API_KEY,
    openAiBaseUrl: values.OPENAI_BASE_URL,
    openAiModel: values.OPENAI_MODEL,
    anthropicApiKey: values.ANTHROPIC_API_KEY,
    geminiApiKey: values.GEMINI_API_KEY,
    xaiApiKey: values.XAI_API_KEY,
    ollamaBaseUrl: values.OLLAMA_BASE_URL,
    secretsKey: values.SECRETS_KEY,
    voiceTtsUrl: values.VOICE_TTS_URL,
    voiceSttUrl: values.VOICE_STT_URL,
    githubClientId: values.GITHUB_CLIENT_ID,
    githubUrl: values.GITHUB_URL.replace(/\/+$/, ''),
    githubApiUrl: values.GITHUB_API_URL.replace(/\/+$/, ''),
    hubIndexUrl: values.HUB_INDEX_URL ?? resolve(__dirname, '../../../../../../hub/dist/index.json'),
  };
}
