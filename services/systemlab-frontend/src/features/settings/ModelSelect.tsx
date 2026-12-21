import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api } from '../../api';
import { useI18n } from '../../i18n';
import type { ProviderId } from '../../types';

/** Several selects may ask for the same provider at once; listing a CLI's models starts a process. */
const pending = new Map<ProviderId, Promise<string[]>>();
function listModels(provider: ProviderId): Promise<string[]> {
  let request = pending.get(provider);
  if (!request) {
    request = api.listProviderModels(provider).finally(() => pending.delete(provider));
    pending.set(provider, request);
  }
  return request;
}

interface Props { provider: ProviderId | null; value: string | null; onChange: (model: string | null) => void }

export function ModelSelect({ provider, value, onChange }: Props) {
  const { t } = useI18n();
  const [attempt, setAttempt] = useState(0);
  const [list, setList] = useState<{ provider: ProviderId; models: string[]; error?: string } | null>(null);
  const current = list && list.provider === provider ? list : null;

  useEffect(() => {
    setList(null);
    if (!provider) return;
    let active = true;
    listModels(provider).then(
      (models) => { if (active) setList({ provider, models }); },
      (error: unknown) => { if (active) setList({ provider, models: [], error: error instanceof Error ? error.message : t.settings.listModelsFailed }); },
    );
    return () => { active = false; };
  }, [provider, attempt]);

  // A provider that lists nothing (a failure, or Azure without a deployment) still accepts a typed name.
  const typed = current !== null && current.models.length === 0;
  // The saved model stays selectable even when the provider no longer lists it.
  const options = [...new Set([...(value ? [value] : []), ...(current?.models ?? [])])];
  return (
    <label className="field">
      <span>{t.settings.model} {provider && <button type="button" className="link-button" onClick={() => setAttempt((count) => count + 1)} title={t.settings.reloadModels}><RefreshCw size={11} /></button>}</span>
      {typed
        ? <input aria-label={t.settings.model} value={value ?? ''} onChange={(event) => onChange(event.target.value || null)} />
        : (
          <select aria-label={t.settings.model} value={value ?? ''} disabled={!provider} onChange={(event) => onChange(event.target.value || null)}>
            <option value="">{!provider ? '—' : current ? t.settings.choose : t.settings.loadingModels}</option>
            {options.map((model) => <option key={model} value={model}>{model}</option>)}
          </select>
        )}
      {current?.error && <small className="form-error">{current.error}</small>}
    </label>
  );
}
