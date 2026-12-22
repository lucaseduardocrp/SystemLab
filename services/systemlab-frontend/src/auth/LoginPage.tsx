import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Github } from 'lucide-react';
import { authApi, type AuthSession, type DeviceCode } from '../api/auth';
import { Button } from '../components/ui';
import { Logo } from '../components/TopBar';
import { useMessages } from '../lib/messages';
import { messages } from './messages';

type Phase = { name: 'idle' } | { name: 'starting' } | { name: 'code'; code: DeviceCode } | { name: 'failed'; reason: 'denied' | 'expired' | 'error'; detail?: string };

export function LoginPage({ session, onSignedIn }: { session: AuthSession; onSignedIn: () => Promise<void> }) {
  const m = useMessages(messages);
  const [phase, setPhase] = useState<Phase>({ name: 'idle' });
  const [clientId, setClientId] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [configured, setConfigured] = useState(session.configured);
  const cancelled = useRef(false);

  useEffect(() => () => { cancelled.current = true; }, []);

  async function saveClientId() {
    setSetupError(null);
    try {
      await authApi.saveClientId(clientId.trim());
      setConfigured(true);
    } catch (reason) {
      setSetupError(reason instanceof Error ? reason.message : m.invalidClientId);
    }
  }

  async function start() {
    setPhase({ name: 'starting' });
    cancelled.current = false;
    try {
      const code = await authApi.startDevice();
      setPhase({ name: 'code', code });
      await follow(code);
    } catch (reason) {
      if (!cancelled.current) setPhase({ name: 'failed', reason: 'error', detail: reason instanceof Error ? reason.message : m.unreachable });
    }
  }

  /** Asks the API every few seconds whether the code was approved. */
  async function follow(code: DeviceCode) {
    let wait = code.interval * 1000;
    while (!cancelled.current) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (cancelled.current) return;
      const { status } = await authApi.poll(code.flowId);
      if (status === 'ok') return void await onSignedIn();
      if (status === 'denied' || status === 'expired') return setPhase({ name: 'failed', reason: status });
      if (status === 'slow_down') wait += 5000;
    }
  }

  async function copy(text: string) {
    await navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function cancel() {
    cancelled.current = true;
    setPhase({ name: 'idle' });
  }

  return (
    <div className="login-page">
      <section className="login-card panel" data-testid="login">
        <Logo />
        {!configured ? (
          <>
            <h1 className="login-title">{m.setupTitle}</h1>
            <p className="muted">{m.setupLead}</p>
            <ol className="login-steps">{m.setupSteps.map((step) => <li key={step}>{step}</li>)}</ol>
            <label className="field"><span>{m.clientId}</span><input value={clientId} onChange={(event) => setClientId(event.target.value)} placeholder="Ov23li…" autoComplete="off" spellCheck={false} /></label>
            {setupError && <p className="banner banner-warning" role="alert">{setupError}</p>}
            <Button variant="primary" block disabled={clientId.trim().length < 8} onClick={() => void saveClientId()}>{m.saveClientId}</Button>
          </>
        ) : (
          <>
            <p className="eyebrow">{m.eyebrow}</p>
            <h1 className="login-title">{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
            <p className="muted">{m.lead}</p>

            {(phase.name === 'idle' || phase.name === 'starting') && (
              <Button variant="primary" block disabled={phase.name === 'starting'} onClick={() => void start()}><Github size={16} />{phase.name === 'starting' ? m.starting : m.signIn}</Button>
            )}

            {phase.name === 'code' && (
              <div className="login-code" role="status">
                <h2>{m.codeTitle}</h2>
                <p className="muted small">{m.codeSteps}</p>
                <button type="button" className="login-user-code" onClick={() => void copy(phase.code.userCode)} title={m.copy} data-testid="user-code">{phase.code.userCode}</button>
                <div className="login-actions">
                  <Button variant="primary" onClick={() => window.open(phase.code.verificationUri, '_blank', 'noopener')}><ExternalLink size={14} />{m.openGithub}</Button>
                  <Button onClick={() => void copy(phase.code.userCode)}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? m.copied : m.copy}</Button>
                </div>
                <p className="mono-dim login-waiting"><i className="login-pulse" />{m.waiting}</p>
                <Button size="sm" onClick={cancel}>{m.cancel}</Button>
              </div>
            )}

            {phase.name === 'failed' && (
              <>
                <p className="banner banner-warning" role="alert">{phase.reason === 'denied' ? m.denied : phase.reason === 'expired' ? m.expired : phase.detail}</p>
                <Button variant="primary" block onClick={() => void start()}><Github size={16} />{m.retry}</Button>
              </>
            )}
          </>
        )}
      </section>
    </div>
  );
}
