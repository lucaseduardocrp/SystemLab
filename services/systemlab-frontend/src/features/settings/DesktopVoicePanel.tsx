import { useEffect, useState } from 'react';
import { CircleCheck, CircleX, Download, LoaderCircle, Mic, RotateCw } from 'lucide-react';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import type { DesktopVoice, DesktopVoiceStatus } from '../../voice/desktop';

const POLL_MS = 2_000;

const messages = {
  en: {
    title: 'Voice', lead: 'So the interviewer listens and speaks on this computer. SystemLab turns the voice on when it opens and off when it closes.',
    install: 'Install the voice', repair: 'Reinstall', retry: 'Try again', size: 'Downloads a few GB, once, into the folder you choose. A window shows the progress.', folder: 'Installed in',
    states: { absent: 'Not installed.', installing: 'Installing… follow the window that opened.', stopped: 'Turned off.', starting: 'Turning on… this can take a minute.', ready: 'Ready: the voice runs on this computer.', failed: 'The voice did not start. Try again or reinstall.' },
    unsupported: 'The local voice is available on Windows only.',
  },
  'pt-BR': {
    title: 'Voz', lead: 'Para o entrevistador ouvir e falar neste computador. O SystemLab liga a voz ao abrir e desliga ao fechar.',
    install: 'Instalar a voz', repair: 'Reinstalar', retry: 'Tentar de novo', size: 'São baixados alguns GB, uma única vez, na pasta que você escolher. Uma janela mostra o andamento.', folder: 'Instalada em',
    states: { absent: 'Não instalada.', installing: 'Instalando… acompanhe na janela que abriu.', stopped: 'Desligada.', starting: 'Ligando… pode levar um minuto.', ready: 'Pronta: a voz roda neste computador.', failed: 'A voz não ligou. Tente de novo ou reinstale.' },
    unsupported: 'A voz local está disponível apenas no Windows.',
  },
};

export function DesktopVoicePanel({ voice }: { voice: DesktopVoice }) {
  const m = useMessages(messages);
  const [status, setStatus] = useState<DesktopVoiceStatus | null>(null);

  useEffect(() => {
    let active = true;
    const read = () => void voice.status().then((value) => { if (active) setStatus(value); });
    read();
    const timer = window.setInterval(read, POLL_MS);
    return () => { active = false; window.clearInterval(timer); };
  }, [voice]);

  const state = status?.state;
  const busy = state === 'installing' || state === 'starting';
  return (
    <>
      <h2 className="section-title"><Mic size={17} />{m.title}</h2>
      <div className="panel setting-card" data-testid="desktop-voice">
        <p className="muted small setting-lead">{m.lead}</p>
        {status && !status.supported && <p className="muted small">{m.unsupported}</p>}
        {status?.supported && (
          <div className="setting-row">
            <div className="setting-text">
              <strong className={`setting-state ${state === 'ready' ? 'ok' : state === 'failed' ? 'bad' : ''}`} role="status">
                {busy ? <LoaderCircle size={15} className="spin" /> : state === 'ready' ? <CircleCheck size={15} /> : <CircleX size={15} />}{m.states[status.state]}
              </strong>
              <small>{state === 'absent' ? m.size : <>{m.folder} <code>{status.dir}</code></>}</small>
            </div>
            <div className="setting-actions">
              {state === 'absent' && <Button variant="primary" size="sm" onClick={() => void voice.install().then(setStatus)}><Download size={14} />{m.install}</Button>}
              {(state === 'failed' || state === 'stopped') && <Button variant="primary" size="sm" onClick={() => void voice.start().then(setStatus)}><RotateCw size={14} />{m.retry}</Button>}
              {(state === 'failed' || state === 'ready' || state === 'stopped') && <Button size="sm" onClick={() => void voice.install().then(setStatus)}><Download size={14} />{m.repair}</Button>}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
