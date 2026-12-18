import { Inject, Injectable } from '@nestjs/common';
import { localized } from '../../../shared/i18n/locale';
import { isCliProvider, type JudgeAssignment, type JudgeRole, type ProviderId, type ProviderStatus, type PublicSettings, type SettingsUpdate, type VoiceSettings } from '../../../shared/types/entities';
import { localServiceUrl } from '../voice/local-url';
import { APP_CONFIG, type AppConfig } from '../config/app-config';
import { AppError } from '../errors/app-error';
import { createProvider, defaultBaseUrls, providerLabels, type LlmProvider, type ProviderCredentials } from '../judges/llm-provider';
import { RecordStore } from '../persistence/record-store';
import { SecretBox } from './secret-box';

export const PROVIDER_IDS: ProviderId[] = ['openai', 'anthropic', 'gemini', 'xai', 'ollama', 'azure-openai', 'claude-cli', 'codex-cli', 'gemini-cli'];
export const DEFAULT_VOICE: VoiceSettings = { ttsUrl: 'http://127.0.0.1:47616', sttUrl: 'http://127.0.0.1:47617' };
export const JUDGE_ROLES: JudgeRole[] = ['rigor', 'pragmatic', 'moderator'];
const NEEDS_KEY: Record<ProviderId, boolean> = { openai: true, anthropic: true, gemini: true, xai: true, ollama: false, 'azure-openai': false, 'claude-cli': false, 'codex-cli': false, 'gemini-cli': false };

interface StoredProvider { apiKey?: string; baseUrl?: string; deployment?: string; enabled?: boolean }
interface StoredSettings {
  providers: Partial<Record<ProviderId, StoredProvider>>;
  judges: Partial<Record<JudgeRole, JudgeAssignment>>;
  samples: 1 | 3;
  hubUrl?: string;
  assistant?: JudgeAssignment;
  voice?: Partial<VoiceSettings>;
}

export interface JudgeRunner { provider: LlmProvider; model: string; label: string }
export interface JudgeSetup { runners: Record<JudgeRole, JudgeRunner>; samples: 1 | 3 }

@Injectable()
export class SettingsService {
  private readonly box: SecretBox;

  constructor(private readonly store: RecordStore, @Inject(APP_CONFIG) private readonly config: AppConfig) {
    this.box = new SecretBox(config.secretsKey);
  }

  async getPublic(): Promise<PublicSettings> {
    const stored = await this.load();
    const providers = PROVIDER_IDS.map((id) => this.status(id, stored));
    const judges = Object.fromEntries(JUDGE_ROLES.map((role) => [role, this.assignment(role, stored, providers)])) as Record<JudgeRole, JudgeAssignment>;
    const assistant = this.assistantAssignment(stored, providers);
    const voice = this.voiceAddresses(stored);
    return { providers, judges, assistant, voice, samples: stored.samples, hubUrl: stored.hubUrl ?? this.config.hubIndexUrl, secretsEncrypted: this.box.encrypted };
  }

  async update(input: SettingsUpdate): Promise<PublicSettings> {
    const stored = await this.load();
    for (const [id, patch] of Object.entries(input.providers ?? {}) as [ProviderId, NonNullable<SettingsUpdate['providers']>[ProviderId]][]) {
      if (!patch) continue;
      const current: StoredProvider = { ...stored.providers[id] };
      const previousUrl = this.effectiveBaseUrl(id, current.baseUrl);
      if (patch.apiKey === null) delete current.apiKey;
      else if (typeof patch.apiKey === 'string' && patch.apiKey.trim()) current.apiKey = this.box.seal(patch.apiKey.trim());
      for (const field of ['baseUrl', 'deployment'] as const) {
        if (patch[field] === null || patch[field] === '') delete current[field];
        else if (typeof patch[field] === 'string') current[field] = patch[field]!.trim().replace(/\/+$/, '');
      }
      // A saved key belongs to the endpoint it was typed for: a new address needs the key again.
      if (this.effectiveBaseUrl(id, current.baseUrl) !== previousUrl && !patch.apiKey?.trim()) delete current.apiKey;
      if (id === 'ollama') current.enabled = true;
      if (isCliProvider(id) && patch.enabled !== undefined) current.enabled = patch.enabled;
      stored.providers[id] = current;
    }
    for (const [role, assignment] of Object.entries(input.judges ?? {}) as [JudgeRole, JudgeAssignment][]) {
      stored.judges[role] = { provider: assignment.provider, model: assignment.model?.trim() || null };
    }
    if (input.assistant) stored.assistant = { provider: input.assistant.provider, model: input.assistant.model?.trim() || null };
    for (const [field, value] of Object.entries(input.voice ?? {}) as [keyof VoiceSettings, string][]) {
      const url = localServiceUrl(value);
      if (value.trim() && !url) throw new AppError(422, 'VALIDATION_ERROR', localized('O serviço de voz precisa estar neste computador (http://127.0.0.1:porta).', 'The voice service must be on this computer (http://127.0.0.1:port).'));
      stored.voice = { ...stored.voice, [field]: url || undefined };
    }
    if (input.samples) stored.samples = input.samples;
    if (input.hubUrl !== undefined) stored.hubUrl = input.hubUrl.trim() || undefined;
    await this.store.write('settings', 'app', stored);
    return this.getPublic();
  }

  /** Builds a provider client from saved settings, falling back to environment variables. */
  async provider(id: ProviderId): Promise<LlmProvider> {
    const credentials = this.credentials(id, await this.load());
    if (!credentials) throw new AppError(422, 'VALIDATION_ERROR', localized(`${providerLabels[id]} não está configurado.`, `${providerLabels[id]} is not configured.`));
    return createProvider(id, credentials);
  }

  /** The model that interviews, assists and grades projects, or null when none is set up. */
  async assistant(): Promise<JudgeRunner | null> {
    const stored = await this.load();
    const { provider, model } = (await this.getPublic()).assistant;
    const credentials = provider ? this.credentials(provider, stored) : null;
    if (!provider || !model || !credentials) return null;
    return { provider: createProvider(provider, credentials), model, label: `${providerLabels[provider]} · ${model}` };
  }

  async voiceSettings(): Promise<VoiceSettings> {
    return this.voiceAddresses(await this.load());
  }

  private voiceAddresses(stored: StoredSettings): VoiceSettings {
    const managed = { ...(this.config.voiceTtsUrl && { ttsUrl: this.config.voiceTtsUrl }), ...(this.config.voiceSttUrl && { sttUrl: this.config.voiceSttUrl }) };
    return { ...DEFAULT_VOICE, ...stored.voice, ...managed };
  }

  /** The OpenAI key, when the official endpoint is configured with one: used for cloud voice. */
  async openAiKey(): Promise<string | null> {
    const credentials = this.credentials('openai', await this.load());
    return credentials?.apiKey && !credentials.baseUrl ? credentials.apiKey : null;
  }

  /** Returns the judge setup, or null when any role is missing a configured provider and model. */
  async judgeSetup(): Promise<JudgeSetup | null> {
    const stored = await this.load();
    const settings = await this.getPublic();
    const runners = {} as Record<JudgeRole, JudgeRunner>;
    for (const role of JUDGE_ROLES) {
      const { provider, model } = settings.judges[role];
      const credentials = provider ? this.credentials(provider, stored) : null;
      if (!provider || !model || !credentials) return null;
      runners[role] = { provider: createProvider(provider, credentials), model, label: `${providerLabels[provider]} · ${model}` };
    }
    return { runners, samples: stored.samples };
  }

  private credentials(id: ProviderId, stored: StoredSettings): ProviderCredentials | null {
    const saved = stored.providers[id] ?? {};
    const apiKey = (saved.apiKey ? this.box.open(saved.apiKey) : null) ?? this.envKeyFor(id, saved);
    const baseUrl = saved.baseUrl ?? this.envBaseUrl(id);
    const deployment = saved.deployment ?? (id === 'azure-openai' ? this.config.azureOpenAiDeployment : undefined);
    if (isCliProvider(id)) return saved.enabled ? {} : null;
    if (id === 'ollama') return saved.enabled || this.config.ollamaBaseUrl ? { baseUrl } : null;
    if (id === 'azure-openai') {
      if (!baseUrl || !deployment) return null;
      if (!apiKey && this.config.environment === 'Development') return null;
      return { apiKey: apiKey ?? undefined, baseUrl, deployment, azureApiVersion: this.config.azureOpenAiApiVersion };
    }
    // A custom OpenAI-compatible endpoint (LM Studio, vLLM, a proxy) may not need a key.
    if (id === 'openai' && !apiKey && baseUrl) return { baseUrl };
    return apiKey ? { apiKey, baseUrl } : null;
  }

  private status(id: ProviderId, stored: StoredSettings): ProviderStatus {
    const saved = stored.providers[id] ?? {};
    const configured = this.credentials(id, stored) !== null;
    const savedKey = saved.apiKey ? this.box.open(saved.apiKey) : null;
    const key = savedKey ?? this.envKeyFor(id, saved);
    const fromSettings = Boolean(savedKey || saved.baseUrl || saved.deployment || saved.enabled);
    return {
      id, label: providerLabels[id], configured, needsKey: NEEDS_KEY[id],
      keyHint: key ? `••••${key.slice(-4)}` : null,
      baseUrl: saved.baseUrl ?? this.envBaseUrl(id) ?? defaultBaseUrls[id],
      deployment: saved.deployment ?? (id === 'azure-openai' ? this.config.azureOpenAiDeployment ?? null : null),
      source: !configured ? null : fromSettings ? 'settings' : 'env',
    };
  }

  /** Explicit choice from settings, otherwise a sensible default derived from what is configured. */
  private assignment(role: JudgeRole, stored: StoredSettings, providers: ProviderStatus[]): JudgeAssignment {
    const explicit = stored.judges[role];
    if (explicit?.provider) return explicit;
    if (this.config.judgeProvider === 'none') return { provider: null, model: null };
    const ready = (id: ProviderId) => providers.find((item) => item.id === id)?.configured;
    if (ready('azure-openai') && this.config.judgeProvider !== 'openai') return { provider: 'azure-openai', model: this.config.azureOpenAiDeployment ?? null };
    if (ready('openai')) return { provider: 'openai', model: this.config.openAiModel ?? null };
    if (ready('anthropic')) return { provider: 'anthropic', model: 'claude-opus-5-5' };
    return { provider: null, model: null };
  }

  /** Explicit choice, otherwise the first configured provider that has a sensible default model. */
  private assistantAssignment(stored: StoredSettings, providers: ProviderStatus[]): JudgeAssignment {
    if (stored.assistant?.provider) return stored.assistant;
    const ready = (id: ProviderId) => providers.find((item) => item.id === id)?.configured;
    if (ready('anthropic')) return { provider: 'anthropic', model: 'claude-opus-5-5' };
    if (ready('openai') && this.config.openAiModel) return { provider: 'openai', model: this.config.openAiModel };
    if (ready('azure-openai') && this.config.azureOpenAiDeployment) return { provider: 'azure-openai', model: this.config.azureOpenAiDeployment };
    const cli = (['claude-cli', 'codex-cli', 'gemini-cli'] as const).find(ready);
    return cli ? { provider: cli, model: 'default' } : { provider: null, model: null };
  }

  private envKey(id: ProviderId): string | null {
    const keys: Record<ProviderId, string | undefined> = {
      openai: this.config.openAiApiKey, anthropic: this.config.anthropicApiKey, gemini: this.config.geminiApiKey,
      xai: this.config.xaiApiKey, ollama: undefined, 'azure-openai': this.config.azureOpenAiApiKey,
      'claude-cli': undefined, 'codex-cli': undefined, 'gemini-cli': undefined,
    };
    return keys[id] ?? null;
  }

  /** Environment keys are only sent to the environment (or default) endpoint, never to one typed in the UI. */
  private envKeyFor(id: ProviderId, saved: StoredProvider): string | null {
    return this.effectiveBaseUrl(id, saved.baseUrl) === this.effectiveBaseUrl(id, undefined) ? this.envKey(id) : null;
  }

  private effectiveBaseUrl(id: ProviderId, savedUrl: string | undefined): string {
    return (savedUrl ?? this.envBaseUrl(id) ?? defaultBaseUrls[id] ?? '').replace(/\/+$/, '');
  }

  private envBaseUrl(id: ProviderId): string | undefined {
    if (id === 'openai' && this.config.openAiBaseUrl && this.config.openAiBaseUrl !== defaultBaseUrls.openai) return this.config.openAiBaseUrl;
    if (id === 'ollama') return this.config.ollamaBaseUrl;
    if (id === 'azure-openai') return this.config.azureOpenAiEndpoint;
    return undefined;
  }

  private async load(): Promise<StoredSettings> {
    const stored = await this.store.read<StoredSettings>('settings', 'app');
    return { providers: stored?.providers ?? {}, judges: stored?.judges ?? {}, samples: stored?.samples ?? 1, hubUrl: stored?.hubUrl, assistant: stored?.assistant, voice: stored?.voice };
  }
}
