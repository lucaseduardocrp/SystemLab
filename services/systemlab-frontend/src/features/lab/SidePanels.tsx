// Right side of the lab room: the topology, the packet capture and the machines.
import { useEffect, useState } from 'react';
import { Download, Eraser, RefreshCw } from 'lucide-react';
import { Button } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';
import { describeFrame, framesToPcap } from './runtime';
import { clearFrames, runtime, useFrames, type LabSession } from './store';
import { TopologyView } from './TopologyView';

const ROWS = 300;

export function TopologyPanel({ session, onSelectNode }: { session: LabSession; onSelectNode: (node: string) => void }) {
  const { lab } = session;
  const machines = lab.nodes.map((node) => ({
    key: `node:${node.name}`, name: node.name, detail: `${node.ramMb} MB`,
    links: node.interfaces.map((item, index) => ({ network: `net:${item.network}`, label: `eth${index}${item.address ? ` ${item.address}` : ''}` })),
  }));
  const networks = lab.networks.map((network) => ({ key: `net:${network.id}`, name: network.id, detail: network.cidr }));
  return <TopologyView machines={machines} networks={networks} onSelect={(key) => { if (key?.startsWith('node:')) onSelectNode(key.slice(5)); }} />;
}

export function CapturePanel() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const frames = useFrames();
  const [filter, setFilter] = useState('');
  const rows = frames.map((frame) => ({ frame, ...describeFrame(frame) }));
  const needle = filter.trim().toLowerCase();
  const visible = needle ? rows.filter((row) => `${row.frame.node} ${row.frame.network} ${row.src} ${row.dst} ${row.protocol} ${row.info}`.toLowerCase().includes(needle)) : rows;
  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });

  const download = () => {
    const url = URL.createObjectURL(new Blob([framesToPcap(frames)], { type: 'application/vnd.tcpdump.pcap' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'systemlab-capture.pcap';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="lab-capture" data-testid="lab-capture">
      <div className="lab-capture-bar">
        <input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={m.captureFilter} aria-label={m.captureFilter} />
        <Button size="sm" disabled={!frames.length} onClick={download}><Download size={13} />{m.download}</Button>
        <button type="button" className="icon-btn" title={m.clear} aria-label={m.clear} onClick={clearFrames}><Eraser size={14} /></button>
      </div>
      {!frames.length ? <p className="muted small lab-pad">{m.captureEmpty}</p> : (
        <>
          <p className="mono-dim lab-pad">{m.captureCount(Math.min(visible.length, ROWS), frames.length)}</p>
          <div className="lab-capture-scroll">
            <table>
              <thead><tr><th>{m.time}</th><th>{m.from}</th><th>{m.source}</th><th>{m.destination}</th><th>{m.protocol}</th><th>{m.details}</th></tr></thead>
              <tbody>
                {visible.slice(-ROWS).map((row, index) => (
                  <tr key={index} className={`proto-${row.protocol}`}>
                    <td>{time.format(row.frame.time)}</td><td title={row.frame.network}>{row.frame.node}</td><td>{row.src}</td><td>{row.dst}</td><td>{row.protocol.toUpperCase()}</td><td>{row.info}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

type Stats = Record<string, { ramMb: number; usedMb: number; uptimeSeconds: number }>;

export function MachinesPanel({ session }: { session: LabSession }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [stats, setStats] = useState<Stats>({});
  const [attempt, setAttempt] = useState(0);
  const { environmentId, lab } = session;

  useEffect(() => {
    let alive = true;
    if (!environmentId) return undefined;
    void Promise.all(lab.nodes.map(async (node) => [node.name, await runtime.stats(environmentId, node.name)] as const))
      .then((entries) => { if (alive) setStats(Object.fromEntries(entries)); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [environmentId, lab, attempt]);

  return (
    <div className="side-scroll">
      {lab.nodes.map((node) => {
        const own = stats[node.name];
        return (
          <section key={node.name} className="lab-machine">
            <strong>{node.name}</strong>
            <p className="muted small">{node.role[locale]}</p>
            <dl>
              <dt>{m.memory}</dt><dd>{own ? `${own.usedMb} / ${own.ramMb} MB` : `${node.ramMb} MB`}</dd>
              <dt>{m.uptime}</dt><dd>{own ? `${Math.floor(own.uptimeSeconds / 60)} min ${own.uptimeSeconds % 60} s` : '—'}</dd>
              {node.interfaces.map((item, index) => [<dt key={`t${index}`}>eth{index}</dt>, <dd key={`d${index}`}>{item.network}{item.address ? ` · ${item.address}` : ''}</dd>])}
            </dl>
          </section>
        );
      })}
      <Button size="sm" onClick={() => setAttempt((value) => value + 1)}><RefreshCw size={13} />{m.refresh}</Button>
    </div>
  );
}
