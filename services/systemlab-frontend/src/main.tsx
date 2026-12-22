import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './auth/AuthProvider';
import { JourneyProvider } from './features/journey/JourneyProvider';
import { I18nProvider } from './i18n';
import { bootHub } from './features/hub/store';
import { initTheme } from './theme/theme';
import './styles/tokens/index.css';
import './styles.css';
import './features/features.css';
import './features/journey/journey.css';

initTheme();

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

// Custom Hub content joins the catalogs before the first screen reads them.
void bootHub().finally(() => ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <I18nProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AuthProvider>
          <JourneyProvider>
            <App />
          </JourneyProvider>
        </AuthProvider>
      </BrowserRouter>
    </I18nProvider>
  </React.StrictMode>,
));
