import { createContext, useContext, useState, type CSSProperties } from 'react';
import { Handle, NodeResizer, Position, useReactFlow, type NodeProps } from '@xyflow/react';
import { ChevronDown } from 'lucide-react';
import { boundarySpecs, boundaryTypes } from '@shared/catalog/boundaries';
import { componentSpecs } from '@shared/catalog/components';
import { findTechnology } from '@shared/catalog/technologies';
import { formatRate } from '@shared/engine/chaos';
import type { ChaosResult } from '../types';
import { useI18n } from '../i18n';
import type { BoundaryFlowNode, ComponentFlowNode, NoteFlowNode } from './designModel';
import { kindIcons } from './kindIcons';
import { TechIcon, hasTechIcon } from '../components/TechIcon';

export const ChaosOverlayContext = createContext<ChaosResult | null>(null);

/** Set by the reference view, which shows a diagram that cannot be edited. */
export const ReadOnlyContext = createContext(false);

/** Instances drawn inside a replica group; larger groups end with a "+N" chip. */
const VISIBLE_REPLICAS = 6;

/** How many instances of this component the current chaos run took down. */
function lostInstances(overlay: ChaosResult | null, id: string, replicas: number): number {
  if (!overlay || overlay.targetId !== id) return 0;
  if (overlay.scenarioId === 'node-failure') return replicas;
  if (overlay.scenarioId === 'replica-loss' || overlay.scenarioId === 'chaos-monkey') return Math.min(replicas, overlay.magnitude ?? 1);
  return 0;
}

export function ComponentNode({ id, data, selected }: NodeProps<ComponentFlowNode>) {
  const { t } = useI18n();
  const overlay = useContext(ChaosOverlayContext);
  const report = overlay?.nodes.find((item) => item.id === id);
  const spec = componentSpecs[data.kind];
  const technology = findTechnology(data.tech);
  const Icon = kindIcons[data.kind];
  const logo = hasTechIcon(data.tech);
  const utilization = report && report.capacity > 0 ? report.load / report.capacity : 0;
  const isTarget = overlay?.targetId === id;
  const grouped = data.replicas > 1;
  const lost = lostInstances(overlay, id, data.replicas);
  const className = `cnode${grouped ? ' cnode-group' : ''} category-${spec.category.toLowerCase()}${selected ? ' selected' : ''}${report ? ` health-${report.health}` : ''}${isTarget ? ' chaos-target' : ''}`;
  const head = (
    <>
      <span className={`cnode-icon${logo ? ' has-logo' : ''}`}>{logo ? <TechIcon id={data.tech} size={22} /> : <Icon size={16} />}</span>
      <span className="cnode-text">
        <span className="cnode-label">{data.label || spec.label}</span>
        <span className="cnode-kind">{technology?.label ?? spec.label}</span>
      </span>
    </>
  );
  return (
    <div className={className} title={report?.reasons.join('\n')}>
      <Handle type="target" position={Position.Left} />
      {grouped ? (
        <>
          <div className="cnode-head">{head}<span className="replica-count" title={t.canvas.replicaGroup(data.replicas)}>×{data.replicas}</span></div>
          <div className="replica-stack" aria-label={t.canvas.replicaGroup(data.replicas)}>
            {Array.from({ length: Math.min(data.replicas, VISIBLE_REPLICAS) }, (_, index) => (
              <span key={index} className={`replica${index < lost ? ' down' : ''}`} title={index < lost ? t.canvas.replicaDown : undefined}>
                {logo ? <TechIcon id={data.tech} size={11} /> : <Icon size={11} />}{index + 1}
              </span>
            ))}
            {data.replicas > VISIBLE_REPLICAS && <span className="replica more">+{data.replicas - VISIBLE_REPLICAS}</span>}
          </div>
        </>
      ) : head}
      {report && (
        <span className="cnode-health">
          <b>{t.canvas.health[report.health]}</b>
          {report.capacity > 0 && <span className="cnode-load" title={`${formatRate(report.load)} / ${formatRate(report.capacity)} req/s`}><i style={{ width: `${Math.min(100, utilization * 100)}%` }} /></span>}
        </span>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export function NoteNode({ id, data, selected }: NodeProps<NoteFlowNode>) {
  const { t } = useI18n();
  const readOnly = useContext(ReadOnlyContext);
  const { updateNodeData } = useReactFlow();
  return (
    <div className={`note-node note-${data.color ?? 'yellow'}${selected ? ' selected' : ''}`}>
      <NodeResizer isVisible={selected && !readOnly} minWidth={140} minHeight={90} />
      <span className="note-grip">{t.canvas.noteGrip}</span>
      <textarea
        className="nodrag nowheel"
        value={data.label}
        readOnly={readOnly}
        placeholder={t.canvas.notePlaceholder}
        onChange={(event) => updateNodeData(id, { label: event.target.value })}
        maxLength={2000}
        aria-label={t.canvas.noteLabel}
      />
    </div>
  );
}

/** A dashed frame that groups components (VPC, region, agent context…). Only its title bar catches the mouse. */
export function BoundaryNode({ id, data, selected }: NodeProps<BoundaryFlowNode>) {
  const { t, locale } = useI18n();
  const readOnly = useContext(ReadOnlyContext);
  const { updateNodeData } = useReactFlow();
  const [picking, setPicking] = useState(false);
  const spec = boundarySpecs[data.boundary];
  return (
    <div className={`boundary-node${selected ? ' selected' : ''}`} style={{ '--boundary': spec.color } as CSSProperties}>
      <NodeResizer isVisible={selected && !readOnly} minWidth={180} minHeight={110} color={spec.color} />
      <div className="boundary-head">
        <button type="button" className="boundary-type nodrag" disabled={readOnly} aria-expanded={picking} title={t.canvas.boundaryChangeType} onClick={() => setPicking((value) => !value)}>
          {spec.label[locale]}{!readOnly && <ChevronDown size={10} />}
        </button>
        {readOnly ? <span className="boundary-label">{data.label}</span> : (
          <input className="boundary-label nodrag" value={data.label} maxLength={60} size={Math.max(8, data.label.length)} aria-label={t.canvas.boundaryName} onChange={(event) => updateNodeData(id, { label: event.target.value })} />
        )}
      </div>
      {picking && !readOnly && (
        <div className="boundary-picker nodrag nowheel" role="menu" onMouseLeave={() => setPicking(false)}>
          {boundaryTypes.map((type) => (
            <button
              key={type} type="button" role="menuitemradio" aria-checked={type === data.boundary} className={type === data.boundary ? 'active' : ''}
              onClick={() => {
                // A name that still is the generated one follows the type.
                const generated = data.label.startsWith(spec.label[locale]);
                updateNodeData(id, { boundary: type, ...(generated ? { label: boundarySpecs[type].label[locale] } : {}) });
                setPicking(false);
              }}
            >
              <i className="boundary-swatch" style={{ background: boundarySpecs[type].color }} />{boundarySpecs[type].label[locale]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export const nodeTypes = { component: ComponentNode, note: NoteNode, boundary: BoundaryNode };
