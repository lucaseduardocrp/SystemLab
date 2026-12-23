// The running lab: missions on the left, one terminal per machine in the middle, topology and capture on the right.
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Flag, GraduationCap, History, Network, Radio, RotateCcw, Server, SquareTerminal, Trash2 } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { Tabs } from '../../components/Tabs';
import { Button, Spinner } from '../../components/ui';
import { categoryPath } from '../categories/catalog';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useTheme } from '../../theme/theme';
import { PanelResizer, usePanelWidth } from '../../workspace/PanelResizer';
import { FinishModal } from './FinishModal';
import { messages } from './messages';
import { MissionsPanel } from './MissionsPanel';
import { CapturePanel, MachinesPanel, TopologyPanel } from './SidePanels';
import { destroyLab, restoreLab, runtime, type LabSession } from './store';
import { mountTerminal, retintTerminals } from './terminals';
import { TutorPanel } from './TutorPanel';

type Side = 'topology' | 'capture' | 'machines' | 'tutor';
type Dialog = 'leave' | 'destroy' | 'reset-baseline' | 'reset-mission' | 'finish' | null;

function TerminalPane({ environmentId, node }: { environmentId: string; node: string }) {
  const container = useRef<HTMLDivElement>(null);
  const { resolved } = useTheme();
  useEffect(() => mountTerminal(runtime, environmentId, node, container.current!), [environmentId, node]);
  // After the theme attribute changes, the terminals read the new tokens.
  useEffect(() => { retintTerminals(); }, [resolved]);
  return <div className="lab-terminal-host" ref={container} data-testid="lab-terminal" />;
}

export function LabRoom({ session }: { session: LabSession }) {
  const m = useMessages(messages);
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const { lab, environmentId } = session;
  const [node, setNode] = useState(lab.nodes[0].name);
  const [side, setSide] = useState<Side>('topology');
  const [dialog, setDialog] = useState<Dialog>(null);
  const left = usePanelWidth('lab-left', 340, 260, 560, '--left-width');
  const right = usePanelWidth('lab-right', 420, 300, 720, '--right-width');
  const guided = lab.missions.length > 0;
  const busy = Boolean(session.busy);

  // Back and forward do not go through the room's buttons: a spare history entry catches them.
  useEffect(() => {
    const guard = () => { if (!window.history.state?.labGuard) window.history.pushState({ ...window.history.state, labGuard: true }, ''); };
    guard();
    const onPop = () => { guard(); setDialog('leave'); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const leave = async (destroy: boolean) => {
    setDialog(null);
    // Replaces the spare entry.
    navigate(categoryPath('labs', lab.slug), { replace: true });
    if (destroy) await destroyLab();
  };
  const confirmReset = async () => {
    const to = dialog === 'reset-mission' ? 'mission' : 'baseline';
    setDialog(null);
    await restoreLab(to);
  };

  return (
    <div className="workspace lab-room" data-testid="lab-room">
      <header className="workspace-bar">
        <div className="workspace-title">
          <button type="button" className="back-link lab-back" onClick={() => setDialog('leave')}><ArrowLeft size={14} />{m.back}</button>
          <strong>{lab.title[locale]}</strong>
        </div>
        {session.busy === 'reset' && <Spinner label={m.resetting} />}
        <div className="workspace-actions">
          {session.completed.length > 0 && <Button size="sm" disabled={busy} onClick={() => setDialog('reset-mission')}><History size={13} />{m.resetMission}</Button>}
          <Button size="sm" disabled={busy} onClick={() => setDialog('reset-baseline')}><RotateCcw size={13} />{m.resetStart}</Button>
          <Button size="sm" variant="danger" disabled={session.busy === 'destroy'} onClick={() => setDialog('destroy')}><Trash2 size={13} />{m.destroy}</Button>
          {guided && <Button size="sm" variant="primary" disabled={busy && session.busy !== 'finish'} onClick={() => setDialog('finish')}><Flag size={13} />{m.finish}</Button>}
        </div>
      </header>
      {session.error && dialog !== 'finish' && <p className="lab-error lab-banner" role="alert">{m.operationFailed}: {session.error}</p>}
      <div className="workspace-body" style={{ ...left.style, ...right.style }}>
        <aside className="side-panel left-panel" aria-label={m.missions}>
          <MissionsPanel session={session} />
          <PanelResizer panel={left} edge="right" label={m.resizeMissions} />
        </aside>
        <main className="workspace-center lab-center">
          <Tabs label={m.terminals} value={node} onChange={setNode} items={lab.nodes.map((item) => ({ id: item.name, label: item.name, icon: <SquareTerminal size={13} /> }))} />
          {environmentId && <TerminalPane key={node} environmentId={environmentId} node={node} />}
        </main>
        <aside className="side-panel right-panel">
          <Tabs<Side> label={m.topology} value={side} onChange={setSide} items={[
            { id: 'topology', label: m.topology, icon: <Network size={13} /> },
            { id: 'capture', label: m.capture, icon: <Radio size={13} /> },
            { id: 'machines', label: m.info, icon: <Server size={13} /> },
            { id: 'tutor', label: 'Tutor', icon: <GraduationCap size={13} /> },
          ]} />
          {side === 'topology' ? <TopologyPanel session={session} onSelectNode={setNode} /> : side === 'capture' ? <CapturePanel /> : side === 'tutor' ? <TutorPanel session={session} node={node} /> : <MachinesPanel session={session} />}
          <PanelResizer panel={right} edge="left" label={m.resizeSide} />
        </aside>
      </div>

      <Modal open={dialog === 'leave'} onClose={() => setDialog(null)} title={m.leaveTitle} size="sm" footer={(
        <>
          <Button onClick={() => setDialog(null)}>{t.common.cancel}</Button>
          <Button onClick={() => void leave(false)}>{m.leaveKeep}</Button>
          <Button variant="danger" onClick={() => void leave(true)}>{m.leaveDestroy}</Button>
        </>
      )}><p className="muted">{m.leaveBody}</p></Modal>
      <Modal open={dialog === 'destroy'} onClose={() => setDialog(null)} title={m.destroyTitle} size="sm" footer={(
        <>
          <Button onClick={() => setDialog(null)}>{t.common.cancel}</Button>
          <Button variant="danger" onClick={() => { setDialog(null); void destroyLab(); }}>{m.destroy}</Button>
        </>
      )}><p className="muted">{m.destroyBody}</p></Modal>
      <Modal open={dialog === 'reset-baseline' || dialog === 'reset-mission'} onClose={() => setDialog(null)} title={m.resetTitle} size="sm" footer={(
        <>
          <Button onClick={() => setDialog(null)}>{t.common.cancel}</Button>
          <Button variant="danger" onClick={() => void confirmReset()}>{dialog === 'reset-mission' ? m.resetMission : m.resetStart}</Button>
        </>
      )}><p className="muted">{m.resetBody}</p></Modal>
      <FinishModal session={session} open={dialog === 'finish'} onClose={() => setDialog(null)} onDestroy={() => void leave(true)} />
    </div>
  );
}
