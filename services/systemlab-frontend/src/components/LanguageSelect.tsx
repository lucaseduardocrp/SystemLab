import { codeLanguages, isServerLanguage, type CodeLanguage } from '@shared/code/languages';
import { api } from '../api';
import { useI18n } from '../i18n';
import { useAsync } from '../lib/useAsync';
import { rememberLanguage } from '../lib/language';

/** Every language the app supports. Those that need a local toolchain stay listed but disabled when it is missing. */
export function LanguageSelect({ value, onChange, label }: { value: CodeLanguage; onChange: (language: CodeLanguage) => void; label: string }) {
  const { t } = useI18n();
  const runtimes = useAsync(() => api.getRuntimes(), []);
  return (
    <select value={value} aria-label={label} onChange={(event) => { const next = event.target.value as CodeLanguage; rememberLanguage(next); onChange(next); }}>
      {codeLanguages.map(({ id, label: name }) => {
        const missing = isServerLanguage(id) && !runtimes.loading && !runtimes.data?.[id]?.available;
        return <option key={id} value={id} disabled={missing && id !== value}>{missing ? `${name} · ${t.common.unavailable}` : name}</option>;
      })}
    </select>
  );
}
