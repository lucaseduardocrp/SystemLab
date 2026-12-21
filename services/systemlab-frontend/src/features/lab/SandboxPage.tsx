// The free lab: draw machines and networks, then boot exactly that topology.
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Network, Play, Server, Trash2 } from 'lucide-react';
import { localized } from '@shared/i18n/locale';
import type { LabDefinition } from '@shared/lab/types';
import { Button } from '../../components/ui';
import { categoryPath } from '../categories/catalog';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { BootFailed, BootScreen, OtherRunning } from './LabGate';
import { LabRoom } from './LabRoom';
import { messages, type LabMessages } from './messages';
import { runtime, SANDBOX_SLUG, startLab, useLabSession } from './store';
import { layout, TopologyView, type Positions } from './TopologyView';
import './lab.css';

interface Machine { key: string; name: string; ramMb: number; links: { network: string; address: string }[] }
interface Lan { key: string; id: string; cidr: string }
interface Draft { machines: Machine[]; networks: Lan[]; positions: Positions }

const RAM_OPTIONS = [128, 256, 512];
const ADDRESS = /^(\d{1,3}\.){3}\d{1,3}\/([0-9]|[12]\d|3[0-2])$/;

const initial: Draft = {
  machines: [
    { key: 'node:1', name: 'alpha', ramMb: 128, links: [{ network: 'net:1', address: '' }] },
    { key: 'node:2', name: 'beta', ramMb: 128, links: [{ network: 'net:1', address: '' }] },
  ],
  networks: [{ key: 'net:1', id: 'lan', cidr: '10.0.0.0/24' }],
  positions: {},
};
// The drawing survives leaving the page.
let remembered = initial;

function problem(draft: Draft, m: LabMessages): string | null {
  const caps = runtime.capabilities();
  if (!draft.machines.length) return m.invalid.empty;
  if (draft.machines.length > caps.maxNodes) return m.invalid.nodes;
  if (draft.machines.reduce((total, item) => total + item.ramMb, 0) > caps.maxRamMb) return m.invalid.ram;
  const names = [...draft.machines.map((item) => item.name), ...draft.networks.map((item) => item.id)];
  if (names.some((name) => !/^[a-z0-9][a-z0-9-]{0,30}$/i.test(name))) return m.invalid.name;
  if (new Set(draft.machines.map((item) => item.name)).size !== draft.machines.length || new Set(draft.networks.map((item) => item.id)).size !== draft.networks.length) return m.invalid.duplicate;
  if (draft.networks.some((item) => !ADDRESS.test(item.cidr))) return m.invalid.cidr;
  if (draft.machines.some((item) => item.links.some((link) => link.address && !ADDRESS.test(link.address)))) return m.invalid.address;
  return null;
}

function toLab(draft: Draft): LabDefinition {
  const networkId = (key: string) => draft.networks.find((item) => item.key === key)!.id;
  return {
    slug: SANDBOX_SLUG, version: 1, category: 'network', difficulty: 'beginner', minutes: 0, driver: 'wasm',
    title: localized(messages['pt-BR'].sandboxTitle, messages.en.sandboxTitle),
    summary: localized(messages['pt-BR'].sandboxSummary, messages.en.sandboxSummary),
    objectives: [], prerequisites: [], skills: [], missions: [],
    networks: draft.networks.map((item) => ({ id: item.id, cidr: item.cidr })),
    nodes: draft.machines.map((item) => ({
      name: item.name, ramMb: item.ramMb, setup: [],
      role: localized(messages['pt-BR'].freeMachine, messages.en.freeMachine),
      interfaces: item.links.map((link) => ({ network: networkId(link.network), ...(link.address ? { address: link.address } : {}) })),
    })),
  };
}

function Editor({ blocked }: { blocked: boolean }) {
  const m = useMessages(messages);
  const [draft, setDraft] = useState(remembered);
  const [selected, setSelected] = useState<string | null>(null);
  const caps = runtime.capabilities();

  const update = (change: (current: Draft) => Draft) => setDraft((current) => (remembered = change(current)));
  const machine = draft.machines.find((item) => item.key === selected);
  const lan = draft.networks.find((item) => item.key === selected);
  const nextKey = (prefix: string, keys: { key: string }[]) => `${prefix}:${Math.max(0, ...keys.map((item) => Number(item.key.split(':')[1]))) + 1}`;

  const topology = {
    machines: draft.machines.map((item) => ({
      key: item.key, name: item.name, detail: `${item.ramMb} MB`,
      links: item.links.map((link, index) => ({ network: link.network, label: `eth${index}${link.address ? ` ${link.address}` : ''}` })),
    })),
    networks: draft.networks.map((item) => ({ key: item.key, name: item.id, detail: item.cidr })),
  };
  const positions = { ...layout(topology.machines, topology.networks), ...draft.positions };
  // Adding a node must not move the ones already placed.
  const pinned = (current: Draft) => ({ ...current, positions });

  const addMachine = () => update((current) => {
    const key = nextKey('node', current.machines);
    const name = `node${key.split(':')[1]}`;
    return { ...pinned(current), positions: { ...positions, [key]: { x: current.machines.length * 120, y: -40 } }, machines: [...current.machines, { key, name, ramMb: 128, links: [] }] };
  });
  const addNetwork = () => update((current) => {
    const key = nextKey('net', current.networks);
    const number = Number(key.split(':')[1]);
    return { ...pinned(current), positions: { ...positions, [key]: { x: current.networks.length * 220, y: 140 } }, networks: [...current.networks, { key, id: `lan${number}`, cidr: `10.0.${number - 1}.0/24` }] };
  });
  const changeMachine = (key: string, change: (item: Machine) => Machine) => update((current) => ({ ...current, machines: current.machines.map((item) => (item.key === key ? change(item) : item)) }));
  const remove = () => {
    update((current) => ({
      ...current,
      machines: current.machines.filter((item) => item.key !== selected).map((item) => ({ ...item, links: item.links.filter((link) => link.network !== selected) })),
      networks: current.networks.filter((item) => item.key !== selected),
    }));
    setSelected(null);
  };

  const invalid = problem(draft, m);

  return (
    <div className="container page lab-sandbox">
      <Link to={categoryPath('labs', SANDBOX_SLUG)} className="back-link"><ArrowLeft size={14} />{m.back}</Link>
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.sandboxTitle}</h1>
        <p className="hero-lead">{m.freeLead}</p>
      </header>
      <div className="toolbar">
        <div className="toolbar-group">
          <Button size="sm" disabled={draft.machines.length >= caps.maxNodes} onClick={addMachine}><Server size={13} />{m.addMachine}</Button>
          <Button size="sm" disabled={draft.networks.length >= 4} onClick={addNetwork}><Network size={13} />{m.addNetwork}</Button>
        </div>
        <div className="toolbar-group toolbar-end">
          <span className="mono-dim">{m.limits(caps.maxNodes, caps.maxRamMb)}</span>
          <Button variant="primary" disabled={blocked || Boolean(invalid)} onClick={() => void startLab(toLab(draft))}><Play size={14} />{m.boot}</Button>
        </div>
      </div>
      {invalid && <p className="lab-error" role="alert">{invalid}</p>}

      <div className="lab-editor">
        <div className="panel lab-editor-canvas">
          <TopologyView
            {...topology} positions={positions} selected={selected} onSelect={setSelected}
            onMove={(key, position) => update((current) => ({ ...current, positions: { ...positions, [key]: position } }))}
            onConnect={(from, to) => changeMachine(from, (item) => (item.links.some((link) => link.network === to) || !draft.networks.some((net) => net.key === to) ? item : { ...item, links: [...item.links, { network: to, address: '' }] }))}
            onDisconnect={(from, to) => changeMachine(from, (item) => ({ ...item, links: item.links.filter((link) => link.network !== to) }))}
          />
        </div>
        <aside className="panel lab-inspector" data-testid="lab-inspector">
          {machine && (
            <>
              <label className="lab-field"><span className="panel-label">{m.name}</span>
                <input value={machine.name} maxLength={31} onChange={(event) => changeMachine(machine.key, (item) => ({ ...item, name: event.target.value }))} />
              </label>
              <label className="lab-field"><span className="panel-label">{m.memoryMb}</span>
                <select value={machine.ramMb} onChange={(event) => changeMachine(machine.key, (item) => ({ ...item, ramMb: Number(event.target.value) }))}>
                  {RAM_OPTIONS.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>
              <span className="panel-label">{m.interfaces}</span>
              {!machine.links.length && <p className="muted small">{m.noInterfaces}</p>}
              {machine.links.map((link, index) => (
                <div key={link.network} className="lab-interface">
                  <span className="mono-dim">eth{index} · {draft.networks.find((item) => item.key === link.network)?.id}</span>
                  <input
                    value={link.address} placeholder={m.addressOptional} aria-label={`eth${index}`}
                    onChange={(event) => changeMachine(machine.key, (item) => ({ ...item, links: item.links.map((own) => (own.network === link.network ? { ...own, address: event.target.value.trim() } : own)) }))}
                  />
                  <button type="button" className="icon-btn" title={m.remove} aria-label={`${m.remove} eth${index}`} onClick={() => changeMachine(machine.key, (item) => ({ ...item, links: item.links.filter((own) => own.network !== link.network) }))}><Trash2 size={13} /></button>
                </div>
              ))}
              <Button size="sm" variant="danger" onClick={remove}><Trash2 size={13} />{m.remove}</Button>
            </>
          )}
          {lan && (
            <>
              <label className="lab-field"><span className="panel-label">{m.name}</span>
                <input value={lan.id} maxLength={31} onChange={(event) => update((current) => ({ ...current, networks: current.networks.map((item) => (item.key === lan.key ? { ...item, id: event.target.value } : item)) }))} />
              </label>
              <label className="lab-field"><span className="panel-label">{m.cidr}</span>
                <input value={lan.cidr} onChange={(event) => update((current) => ({ ...current, networks: current.networks.map((item) => (item.key === lan.key ? { ...item, cidr: event.target.value.trim() } : item)) }))} />
              </label>
              <Button size="sm" variant="danger" onClick={remove}><Trash2 size={13} />{m.remove}</Button>
            </>
          )}
          {!machine && !lan && <p className="muted small">{m.selectSomething} {m.connectHint}</p>}
        </aside>
      </div>
      <p className="muted small">{m.safety}</p>
    </div>
  );
}

export function SandboxPage() {
  const session = useLabSession();
  const { locale } = useI18n();
  if (session?.lab.slug === SANDBOX_SLUG) {
    if (session.phase === 'creating') return <BootScreen session={session} />;
    if (session.phase === 'failed') return <BootFailed session={session} />;
    return <LabRoom key={session.startedAt} session={session} />;
  }
  const blocked = session !== null && session.phase !== 'failed';
  return (
    <>
      {blocked && <div className="container page-back" key={locale}><OtherRunning session={session} /></div>}
      <Editor blocked={blocked} />
    </>
  );
}
