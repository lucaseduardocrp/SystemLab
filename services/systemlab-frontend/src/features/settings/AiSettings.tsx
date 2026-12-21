import { useState } from 'react';
import { desktopVoice } from '../../voice/desktop';
import { Bot, Check, CircleCheck, CircleX, LoaderCircle, Mic, Save, SquareTerminal } from 'lucide-react';
import { DesktopVoicePanel } from './DesktopVoicePanel';
import type { CliStatus } from '@shared/types/entities';
import { api } from '../../api';
import { ai } from '../../api/ai';
import { voiceApi } from '../../api/voice';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import type { JudgeAssignment, ProviderId, PublicSettings } from '../../types';

const messages = {
  en: {
    cliTitle: 'Command-line AI', cliLead: 'Use Claude Code, Codex or Gemini CLI with the login you already have, without an API key. SystemLab runs them with no tools, in an empty folder.',
    detected: (version: string) => `Installed · ${version}`, missing: 'Not found on this computer', checking: 'Looking…', enable: 'Use this CLI', enabled: 'Enabled', disable: 'Turn off',
    assistantTitle: 'Assistant AI', assistantLead: 'Interviews you, helps with code and grades project rounds. The judges below are configured separately.',
    provider: 'Provider', model: 'Model', choose: 'Choose…', save: 'Save', saved: 'Saved.', test: 'Test', answered: 'It answers.', none: 'Connect a provider or enable a CLI first.',
    voiceTitle: 'Voice', voiceLead: 'The mock interview speaks and listens with the local services (Kokoro on port 47616, whisper.cpp on 47617), falling back to OpenAI with your key and then to the browser.',
    tts: 'Voice service (Kokoro) address', stt: 'Transcription service (Whisper) address', speaks: 'Speaks with', listens: 'Listens with',
    engines: { local: 'this computer', openai: 'OpenAI', none: 'the browser (or typing)' },
  },
  'pt-BR': {
    cliTitle: 'IA por linha de comando', cliLead: 'Use o Claude Code, Codex ou Gemini CLI com o login que você já tem, sem chave de API. O SystemLab os executa sem ferramentas, numa pasta vazia.',
    detected: (version: string) => `Instalado · ${version}`, missing: 'Não encontrado neste computador', checking: 'Procurando…', enable: 'Usar esta CLI', enabled: 'Ativada', disable: 'Desativar',
    assistantTitle: 'IA assistente', assistantLead: 'Faz a entrevista, ajuda no código e corrige as rodadas de projeto. Os juízes abaixo são configurados à parte.',
    provider: 'Provedor', model: 'Modelo', choose: 'Escolha…', save: 'Salvar', saved: 'Salvo.', test: 'Testar', answered: 'Respondeu.', none: 'Conecte um provedor ou ative uma CLI primeiro.',
    voiceTitle: 'Voz', voiceLead: 'A entrevista simulada fala e ouve com os serviços locais (Kokoro na porta 47616, whisper.cpp na 47617), depois OpenAI com a sua chave e, por fim, o navegador.',
    tts: 'Endereço do serviço de voz (Kokoro)', stt: 'Endereço do serviço de transcrição (Whisper)', speaks: 'Fala com', listens: 'Ouve com',
    engines: { local: 'este computador', openai: 'OpenAI', none: 'o navegador (ou digitação)' },
  },
};

interface SectionProps { settings: PublicSettings; onSaved: (settings: PublicSettings) => void }

export function CliSection({ settings, onSaved }: SectionProps) {
  const m = useMessages(messages);
  const detected = useAsync(() => ai.detectClis(), []);
  const [busy, setBusy] = useState<string | null>(null);

  async function toggle(id: CliStatus['id'], enabled: boolean) {
    setBusy(id);
    try {
      onSaved(await api.updateSettings({ providers: { [id]: { enabled } } }));
    } finally {
      setBusy(null);
    }
  }

  const clis = settings.providers.filter((provider) => provider.id.endsWith('-cli'));
  return (
    <>
      <h2 className="section-title"><SquareTerminal size={17} />{m.cliTitle}</h2>
      <p className="muted small">{m.cliLead}</p>
      <div className="provider-grid">
        {clis.map((provider) => {
          const info = detected.data?.find((item) => item.id === provider.id);
          return (
            <section key={provider.id} className={`panel provider-card${provider.configured ? ' configured' : ''}`} data-testid={`cli-${provider.id}`}>
              <header>
                <h3>{provider.label}</h3>
                {provider.configured && <span className="provider-status on"><CircleCheck size={13} />{m.enabled}</span>}
              </header>
              <p className="muted small">
                {detected.loading ? m.checking : info?.installed ? <><CircleCheck size={12} /> {m.detected(info.version ?? '')}</> : <><CircleX size={12} /> {m.missing}</>}
              </p>
              <div className="provider-actions">
                {provider.configured
                  ? <Button size="sm" disabled={busy !== null} onClick={() => void toggle(provider.id as CliStatus['id'], false)}>{m.disable}</Button>
                  : <Button size="sm" variant="primary" disabled={busy !== null || !info?.installed} onClick={() => void toggle(provider.id as CliStatus['id'], true)}>{busy === provider.id ? <LoaderCircle size={14} className="spin" /> : <Check size={14} />}{m.enable}</Button>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

export function AssistantSection({ settings, onSaved }: SectionProps) {
  const m = useMessages(messages);
  const [draft, setDraft] = useState<JudgeAssignment | null>(null);
  const assignment = draft ?? settings.assistant;
  const [models, setModels] = useState<string[]>([]);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const configured = settings.providers.filter((provider) => provider.configured);

  function choose(provider: ProviderId | null) {
    setStatus(null);
    setModels([]);
    const suggested = provider?.endsWith('-cli') ? 'default' : provider === 'anthropic' ? 'claude-opus-5-5' : null;
    setDraft({ provider, model: suggested });
    if (provider) api.listProviderModels(provider).then(setModels, () => setModels([]));
  }

  async function run(action: () => Promise<{ ok: boolean; text: string }>) {
    setBusy(true);
    setStatus(null);
    try {
      setStatus(await action());
    } catch (error) {
      setStatus({ ok: false, text: error instanceof Error ? error.message : String(error) });
    } finally {
      setBusy(false);
    }
  }

  const save = () => run(async () => {
    onSaved(await api.updateSettings({ assistant: assignment }));
    setDraft(null);
    return { ok: true, text: m.saved };
  });
  const test = () => run(async () => {
    const result = await api.testProvider(assignment.provider!, assignment.model!);
    return { ok: result.ok, text: result.ok ? m.answered : result.error ?? '' };
  });

  return (
    <>
      <h2 className="section-title"><Bot size={17} />{m.assistantTitle}</h2>
      <div className="panel assistant-config" data-testid="assistant-config">
        <p className="muted small">{configured.length ? m.assistantLead : m.none}</p>
        <div className="assistant-fields">
          <label className="field"><span>{m.provider}</span>
            <select value={assignment.provider ?? ''} onChange={(event) => choose((event.target.value || null) as ProviderId | null)}>
              <option value="">{m.choose}</option>
              {configured.map((provider) => <option key={provider.id} value={provider.id}>{provider.label}</option>)}
            </select>
          </label>
          <label className="field"><span>{m.model}</span>
            <input list="models-assistant" value={assignment.model ?? ''} disabled={!assignment.provider} onChange={(event) => setDraft({ ...assignment, model: event.target.value })} />
            <datalist id="models-assistant">{models.map((model) => <option key={model} value={model} />)}</datalist>
          </label>
        </div>
        <div className="provider-actions">
          <Button variant="primary" size="sm" disabled={busy || !assignment.provider || !assignment.model} onClick={() => void save()}><Save size={14} />{m.save}</Button>
          <Button size="sm" disabled={busy || !assignment.provider || !assignment.model} onClick={() => void test()}>{busy ? <LoaderCircle size={14} className="spin" /> : <Check size={14} />}{m.test}</Button>
          {status && <span className={`inline-status ${status.ok ? 'ok' : 'error'}`}>{status.text}</span>}
        </div>
      </div>
    </>
  );
}

/** The desktop app runs the voice itself; elsewhere the person says where the services are. */
export function VoiceSection(props: SectionProps) {
  const desktop = desktopVoice();
  return desktop ? <DesktopVoicePanel voice={desktop} /> : <VoiceAddresses {...props} />;
}

function VoiceAddresses({ settings, onSaved }: SectionProps) {
  const m = useMessages(messages);
  const [voice, setVoice] = useState(settings.voice);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const status = useAsync(() => voiceApi.status(), [settings.voice.ttsUrl, settings.voice.sttUrl]);

  async function save() {
    try {
      onSaved(await api.updateSettings({ voice }));
      setMessage({ ok: true, text: m.saved });
      status.reload();
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : String(error) });
    }
  }

  return (
    <>
      <h2 className="section-title"><Mic size={17} />{m.voiceTitle}</h2>
      <form className="panel assistant-config" onSubmit={(event) => { event.preventDefault(); void save(); }}>
        <p className="muted small">{m.voiceLead}</p>
        <div className="assistant-fields">
          <label className="field"><span>{m.tts}</span><input value={voice.ttsUrl} onChange={(event) => setVoice({ ...voice, ttsUrl: event.target.value })} /></label>
          <label className="field"><span>{m.stt}</span><input value={voice.sttUrl} onChange={(event) => setVoice({ ...voice, sttUrl: event.target.value })} /></label>
        </div>
        <div className="provider-actions">
          <Button type="submit" variant="primary" size="sm"><Save size={14} />{m.save}</Button>
          {status.data && <span className="muted small" data-testid="voice-status">{m.speaks} {m.engines[status.data.tts ?? 'none']} · {m.listens} {m.engines[status.data.stt ?? 'none']}</span>}
          {message && <span className={`inline-status ${message.ok ? 'ok' : 'error'}`}>{message.text}</span>}
        </div>
      </form>
    </>
  );
}
