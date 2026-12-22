import { NavLink, useLocation } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { useI18n } from '../i18n';
import { JourneyChip } from '../features/journey/JourneyChip';

export function Logo() {
  const { t } = useI18n();
  return (
    <NavLink to="/" className="logo" aria-label={t.topbar.home}>
      <span className="logo-mark">S</span>
      <span className="logo-name">SystemLab</span>
    </NavLink>
  );
}

// The header exists only on the home page; every other screen is its own focus.
export function TopBar() {
  return useLocation().pathname === '/' ? <HomeHeader /> : null;
}

function HomeHeader() {
  const { t, locale } = useI18n();
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Logo />
        <nav className="topnav" aria-label={t.topbar.navigation}>
          <NavLink to="/" end>Labs</NavLink>
          <NavLink to="/journey">{locale === 'en' ? 'Journey' : 'Jornada'}</NavLink>
          <NavLink to="/interview">{locale === 'en' ? 'Interview' : 'Entrevista'}</NavLink>
          <NavLink to="/skills">{locale === 'en' ? 'Skills' : 'Habilidades'}</NavLink>
          <NavLink to="/sessions">{t.topbar.sessions}</NavLink>
          <NavLink to="/hub">Hub</NavLink>
        </nav>
        <div className="topbar-right">
          <JourneyChip />
          <NavLink to="/settings" className="icon-btn" aria-label={t.topbar.settings} title={t.topbar.settings}><Settings size={16} /></NavLink>
        </div>
      </div>
    </header>
  );
}
