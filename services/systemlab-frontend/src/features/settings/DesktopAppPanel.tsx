import { useEffect, useState } from 'react';
import { AppWindow, FolderOpen, RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';

/** What the desktop app exposes about itself (see its preload.cjs). */
interface DesktopApp {
  info(): Promise<{ version: string; updates: boolean }>;
  checkForUpdates(): Promise<void>;
  openLogs(): Promise<void>;
}

const bridge = () => (globalThis as { systemlabDesktop?: { app?: DesktopApp } }).systemlabDesktop?.app;

const messages = {
  en: {
    title: 'Application', version: 'Version', check: 'Check for updates', logs: 'Open error log folder',
    lead: 'Errors are recorded only on this computer. When reporting a problem, attach errors.log and check its contents first.',
  },
  'pt-BR': {
    title: 'Aplicativo', version: 'Versão', check: 'Procurar atualizações', logs: 'Abrir pasta de registros de erro',
    lead: 'Os erros são registrados apenas neste computador. Ao relatar um problema, anexe o errors.log e confira o conteúdo antes.',
  },
};

export function DesktopAppPanel() {
  const m = useMessages(messages);
  const app = bridge();
  const [info, setInfo] = useState<{ version: string; updates: boolean } | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    let active = true;
    void app?.info().then((value) => { if (active) setInfo(value); });
    return () => { active = false; };
  }, [app]);

  if (!app || !info) return null;
  return (
    <>
      <h2 className="section-title"><AppWindow size={17} />{m.title}</h2>
      <div className="panel setting-card" data-testid="desktop-app">
        <div className="setting-row">
          <div className="setting-text">
            <strong>{m.version} {info.version}</strong>
            <small>{m.lead}</small>
          </div>
          <div className="setting-actions">
            {info.updates && (
              <Button variant="primary" size="sm" disabled={checking} onClick={() => { setChecking(true); void app.checkForUpdates().finally(() => setChecking(false)); }}>
                <RefreshCw size={14} className={checking ? 'spin' : undefined} />{m.check}
              </Button>
            )}
            <Button size="sm" onClick={() => void app.openLogs()}><FolderOpen size={14} />{m.logs}</Button>
          </div>
        </div>
      </div>
    </>
  );
}
