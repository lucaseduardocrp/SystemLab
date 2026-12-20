import { Link, NavLink, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { House, Monitor, Moon, Settings, Sun } from 'lucide-react';
import { localeNames, locales } from '@shared/i18n/locale';
import { api } from '../api';
import { SETTINGS_CHANGED_EVENT } from '../api/httpClient';
import { useI18n } from '../i18n';
import { useAsync } from '../lib/useAsync';
import { themePreferences, useTheme, type ThemePreference } from '../theme/theme';

const localeShort = { 'pt-BR': 'PT', en: 'EN' } as const;

export function Logo() {
  const { t } = useI18n();
  return (
    <NavLink to="/" className="logo" aria-label={t.topbar.home}>
      <span className="logo-mark">S</span>
      <span className="logo-name">SystemLab</span>
    </NavLink>
  );
}

function LanguageSwitch() {
  const { locale, setLocale, t } = useI18n();
  return (
    <div className="lang-switch" role="radiogroup" aria-label={t.meta.language}>
      {locales.map((item) => (
        <button key={item} type="button" role="radio" aria-checked={locale === item} className={locale === item ? 'active' : ''} title={localeNames[item]} lang={item} onClick={() => setLocale(item)}>
          {localeShort[item]}
        </button>
      ))}
    </div>
  );
}

const themeIcons = { system: Monitor, light: Sun, dark: Moon } as const;

function ThemeSwitch() {
  const { t } = useI18n();
  const { preference, setPreference } = useTheme();
  const labels: Record<ThemePreference, string> = { system: t.meta.themeSystem, light: t.meta.themeLight, dark: t.meta.themeDark };
  return (
    <div className="lang-switch theme-switch" role="radiogroup" aria-label={t.meta.theme}>
      {themePreferences.map((item) => {
        const Icon = themeIcons[item];
        return (
          <button key={item} type="button" role="radio" aria-checked={preference === item} aria-label={labels[item]} className={preference === item ? 'active' : ''} title={labels[item]} onClick={() => setPreference(item)}>
            <Icon size={14} />
          </button>
        );
      })}
    </div>
  );
}

export function TopBar() {
  const { t, locale } = useI18n();
  // The brand, the main navigation and the access badge belong to the home page; elsewhere the page itself is the focus.
  const home = useLocation().pathname === '/';
  const health = useAsync(() => api.getHealth(), []);
  const { reload } = health;
  useEffect(() => {
    window.addEventListener(SETTINGS_CHANGED_EVENT, reload);
    return () => window.removeEventListener(SETTINGS_CHANGED_EVENT, reload);
  }, [reload]);
  const judges = api.mode === 'local'
    ? { tone: 'offline', label: t.topbar.offline.label, title: t.topbar.offline.title }
    : health.data?.judgeProvider
      ? { tone: 'on', label: t.topbar.judgesOn.label, title: t.topbar.judgesOn.title(health.data.judgeProvider) }
      : health.error
        ? { tone: 'off', label: t.topbar.apiOff, title: health.error }
        : { tone: 'off', label: t.topbar.judgesOff.label, title: t.topbar.judgesOff.title };

  return (
    <header className="topbar">
      <div className="topbar-inner">
        {home ? <Logo /> : <NavLink to="/" className="icon-btn" aria-label={t.topbar.home} title={t.topbar.home}><House size={16} /></NavLink>}
        {home && <nav className="topnav" aria-label={t.topbar.navigation}>
          <NavLink to="/" end>{t.topbar.library}</NavLink>
          <NavLink to="/tracks">{locale === 'en' ? 'Tracks' : 'Trilhas'}</NavLink>
          <NavLink to="/dsa">DSA</NavLink>
          <NavLink to="/projects">{locale === 'en' ? 'Projects' : 'Projetos'}</NavLink>
          <NavLink to="/interview">{locale === 'en' ? 'Interview' : 'Entrevista'}</NavLink>
          <NavLink to="/skills">{locale === 'en' ? 'Skills' : 'Habilidades'}</NavLink>
          <NavLink to="/learn">{t.topbar.learn}</NavLink>
          <NavLink to="/hub">{t.topbar.hub}</NavLink>
          <NavLink to="/sessions">{t.topbar.sessions}</NavLink>
        </nav>}
        <div className="topbar-right">
          {!health.loading && <Link to="/settings" className={`status-pill status-${judges.tone}`} title={judges.title}><i />{judges.label}</Link>}
          {home && <span className="access-pill">{t.topbar.fullAccess}</span>}
          <ThemeSwitch />
          <LanguageSwitch />
          <NavLink to="/settings" className="icon-btn" aria-label={t.topbar.settings} title={t.topbar.settings}><Settings size={16} /></NavLink>
        </div>
      </div>
    </header>
  );
}
