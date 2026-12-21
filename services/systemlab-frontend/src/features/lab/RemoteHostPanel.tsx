import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import { remoteMessages } from './remoteMessages';

interface RemoteView { enabled: boolean; host: string; port: number; certificate: string; hasToken: boolean }
interface RemoteInput { enabled: boolean; host: string; port: number; certificate: string; token: string }
interface RemoteBridge {
  get(): Promise<RemoteView>;
  save(config: RemoteInput): Promise<RemoteView>;
  remove(): Promise<RemoteView>;
  test(config: RemoteInput): Promise<void>;
}

const bridge = () => (globalThis as { systemlabDesktop?: { lab?: { remote?: RemoteBridge } } }).systemlabDesktop?.lab?.remote;
const reason = (error: unknown) => String(error instanceof Error ? error.message : error).replace(/^Error invoking remote method '[^']+': (Error: )?/, '');
const fromView = (view: RemoteView): RemoteInput => ({ enabled: view.enabled, host: view.host, port: view.port, certificate: view.certificate, token: '' });

/** Configuration of driver C. Only in the desktop app, which keeps the token and makes the connection. */
export function RemoteHostPanel() {
  const m = useMessages(remoteMessages);
  const remote = bridge();
  const [form, setForm] = useState<RemoteInput | null>(null);
  const [hasToken, setHasToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);

  const show = (view: RemoteView) => { setForm(fromView(view)); setHasToken(view.hasToken); };
  useEffect(() => { void bridge()?.get().then(show, (error) => setStatus({ error: true, text: reason(error) })); }, []);

  if (!remote || !form) return null;

  const change = (patch: Partial<RemoteInput>) => { setForm({ ...form, ...patch }); setStatus(null); };
  const run = async (task: () => Promise<string>) => {
    setBusy(true);
    setStatus(null);
    try {
      setStatus({ error: false, text: await task() });
    } catch (error) {
      setStatus({ error: true, text: reason(error) });
    } finally {
      setBusy(false);
    }
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => { show(await remote.save(form)); return m.saved; });
  };

  return (
    <details className="panel lab-remote" data-testid="lab-remote">
      <summary>{m.title}</summary>
      <p className="muted small">{m.lead}</p>
      <form onSubmit={save}>
        <label className="lab-remote-toggle"><input type="checkbox" checked={form.enabled} onChange={(event) => change({ enabled: event.target.checked })} />{m.enabled}</label>
        <label className="field"><span>{m.host}</span><input value={form.host} required onChange={(event) => change({ host: event.target.value })} /></label>
        <label className="field"><span>{m.port}</span><input type="number" min={1} max={65535} value={form.port} required onChange={(event) => change({ port: Number(event.target.value) })} /></label>
        <label className="field"><span>{m.token}</span><input type="password" autoComplete="off" value={form.token} placeholder={hasToken ? m.tokenSaved : ''} onChange={(event) => change({ token: event.target.value })} /></label>
        <label className="field"><span>{m.certificate}</span><textarea rows={4} spellCheck={false} value={form.certificate} onChange={(event) => change({ certificate: event.target.value })} /><small className="muted">{m.certificateHint}</small></label>
        <div className="toolbar">
          <Button type="submit" variant="primary" size="sm" disabled={busy}>{m.save}</Button>
          <Button type="button" size="sm" disabled={busy || !form.host} onClick={() => void run(async () => { await remote.test(form); return m.ok; })}>{m.test}</Button>
          {hasToken && <Button type="button" size="sm" variant="danger" disabled={busy} onClick={() => void run(async () => { show(await remote.remove()); return m.removed; })}>{m.remove}</Button>}
        </div>
      </form>
      {status && <p role={status.error ? 'alert' : 'status'} className="state-box">{status.text}</p>}
    </details>
  );
}
