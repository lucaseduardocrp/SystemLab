import { Monitor, Moon, Palette, Sun } from 'lucide-react';
import { localeNames, locales } from '@shared/i18n/locale';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { themePreferences, useTheme, type ThemePreference } from '../../theme/theme';

const messages = {
  en: { title: 'Appearance', theme: 'Theme', themeHint: 'Follow the system, or always use the light or dark theme.', language: 'Language', languageHint: 'The language of the app. The interview language is chosen separately when you start one.' },
  'pt-BR': { title: 'Aparência', theme: 'Tema', themeHint: 'Siga o sistema ou use sempre o tema claro ou escuro.', language: 'Idioma', languageHint: 'O idioma do aplicativo. O idioma da entrevista é escolhido à parte, ao iniciar uma.' },
};

const themeIcons = { system: Monitor, light: Sun, dark: Moon } as const;

export function AppearanceSection() {
  const m = useMessages(messages);
  const { t, locale, setLocale } = useI18n();
  const { preference, setPreference } = useTheme();
  const labels: Record<ThemePreference, string> = { system: t.meta.themeSystem, light: t.meta.themeLight, dark: t.meta.themeDark };
  return (
    <>
      <h2 className="section-title"><Palette size={17} />{m.title}</h2>
      <div className="panel setting-card" data-testid="appearance">
        <div className="setting-row">
          <div className="setting-text"><strong>{m.theme}</strong><small>{m.themeHint}</small></div>
          <div className="segmented" role="radiogroup" aria-label={t.meta.theme}>
            {themePreferences.map((item) => {
              const Icon = themeIcons[item];
              return <button key={item} type="button" role="radio" aria-checked={preference === item} className={preference === item ? 'active' : ''} onClick={() => setPreference(item)}><Icon size={14} />{labels[item]}</button>;
            })}
          </div>
        </div>
        <div className="setting-row setting-divided">
          <div className="setting-text"><strong>{m.language}</strong><small>{m.languageHint}</small></div>
          <div className="segmented" role="radiogroup" aria-label={t.meta.language}>
            {locales.map((item) => <button key={item} type="button" role="radio" aria-checked={locale === item} className={locale === item ? 'active' : ''} lang={item} onClick={() => setLocale(item)}>{localeNames[item]}</button>)}
          </div>
        </div>
      </div>
    </>
  );
}
