import type { Edge, Node } from '@xyflow/react';
import { componentSpecs } from '@shared/catalog/components';
import { findTechnology } from '@shared/catalog/technologies';
import type { Messages } from '../i18n';
import { boundarySpecs } from '@shared/catalog/boundaries';
import type { Locale } from '@shared/i18n/locale';
import type { BoundaryType, CanvasEdge, CanvasNode, ComponentKind, ComponentOptionValue, Design, NoteColor } from '../types';

export type ComponentNodeData = { kind: ComponentKind; label: string; replicas: number; notes?: string; tech?: string; config?: Record<string, ComponentOptionValue> };
export type NoteNodeData = { label: string; color?: NoteColor };
export type BoundaryNodeData = { label: string; boundary: BoundaryType };
export type ComponentFlowNode = Node<ComponentNodeData, 'component'>;
export type NoteFlowNode = Node<NoteNodeData, 'note'>;
export type BoundaryFlowNode = Node<BoundaryNodeData, 'boundary'>;
export type FlowNode = ComponentFlowNode | NoteFlowNode | BoundaryFlowNode;
/** What can be added from the palette: a component kind or a canvas annotation. */
export type AddKind = ComponentKind | 'note' | 'boundary';

export const BOUNDARY_SIZE = { width: 340, height: 220 };
export const NOTE_SIZE = { width: 210, height: 150 };
export type FlowEdge = Edge<{ async?: boolean; protocol?: string }>;

export function decorateEdge(edge: FlowEdge): FlowEdge {
  const async = Boolean(edge.data?.async);
  // Floating edges attach to the nearest sides of both nodes; the arrow head is drawn by the edge itself.
  return { ...edge, type: 'floating', animated: async, className: async ? 'edge-async' : undefined };
}

export function toFlow(design: Pick<Design, 'nodes' | 'edges'>): { nodes: FlowNode[]; edges: FlowEdge[] } {
  const nodes = design.nodes.map((node): FlowNode => {
    const { id, position } = node;
    if (node.type === 'note') return { id, type: 'note', position, width: node.width ?? NOTE_SIZE.width, height: node.height ?? NOTE_SIZE.height, data: { label: node.data.label, color: node.data.color } };
    // Boundaries are drawn behind the components and connections they group.
    if (node.type === 'boundary') return { id, type: 'boundary', position, width: node.width ?? BOUNDARY_SIZE.width, height: node.height ?? BOUNDARY_SIZE.height, zIndex: -1, data: { label: node.data.label, boundary: node.data.boundary ?? 'boundary' } };
    return { id, type: 'component', position, data: { kind: node.data.kind ?? 'service', label: node.data.label, replicas: node.data.replicas ?? 1, notes: node.data.notes, tech: node.data.tech, config: node.data.config } };
  });
  const edges = design.edges.map((edge) => decorateEdge({ id: edge.id, source: edge.source, target: edge.target, label: edge.label, data: { async: edge.async, protocol: edge.protocol } }));
  return { nodes, edges };
}

export function fromFlow(nodes: FlowNode[], edges: FlowEdge[]): Pick<Design, 'nodes' | 'edges'> {
  const round = (value: number) => Math.round(value * 10) / 10;
  return {
    nodes: nodes.map((node): CanvasNode => {
      const base = { id: node.id, position: { x: round(node.position.x), y: round(node.position.y) } };
      // Notes left at their default size do not store it.
      const isDefault = node.type === 'note' && node.width === NOTE_SIZE.width && node.height === NOTE_SIZE.height;
      const size = node.width && node.height && !isDefault ? { width: round(node.width), height: round(node.height) } : {};
      if (node.type === 'note') return { ...base, ...size, type: 'note', data: { label: node.data.label, ...(node.data.color ? { color: node.data.color } : {}) } };
      if (node.type === 'boundary') return { ...base, ...size, type: 'boundary', data: { label: node.data.label, boundary: node.data.boundary } };
      return { ...base, type: 'component', data: { kind: node.data.kind, label: node.data.label, replicas: node.data.replicas, ...(node.data.notes ? { notes: node.data.notes } : {}), ...(node.data.tech ? { tech: node.data.tech } : {}), ...(node.data.config && Object.keys(node.data.config).length ? { config: node.data.config } : {}) } };
    }),
    edges: edges.map((edge): CanvasEdge => ({
      id: edge.id, source: edge.source, target: edge.target,
      ...(typeof edge.label === 'string' && edge.label.trim() ? { label: edge.label.trim() } : {}),
      ...(edge.data?.async ? { async: true } : {}),
      ...(edge.data?.protocol ? { protocol: edge.data.protocol } : {}),
    })),
  };
}

export function uniqueLabel(base: string, existing: FlowNode[]): string {
  const taken = new Set(existing.map((node) => node.data.label));
  let label = base;
  for (let index = 2; taken.has(label); index += 1) label = `${base} ${index}`;
  return label;
}

export function newComponentNode(kind: ComponentKind, position: { x: number; y: number }, existing: FlowNode[], tech?: string): ComponentFlowNode {
  const technology = findTechnology(tech);
  const usable = technology?.kind === kind ? technology : undefined;
  const label = uniqueLabel(usable?.label ?? componentSpecs[kind].label, existing);
  return { id: `${kind}-${crypto.randomUUID().slice(0, 8)}`, type: 'component', position, data: { kind, label, replicas: 1, ...(usable ? { tech: usable.id } : {}) }, selected: true };
}

/** Copy of a node (component or note) offset on the canvas, with a fresh id and label. */
export function duplicateNode(node: FlowNode, existing: FlowNode[]): FlowNode {
  const id = `${node.type === 'component' ? node.data.kind : node.type}-${crypto.randomUUID().slice(0, 8)}`;
  const position = { x: node.position.x + 40, y: node.position.y + 40 };
  if (node.type === 'note') return { id, type: 'note', position, width: node.width, height: node.height, data: { ...node.data }, selected: true };
  if (node.type === 'boundary') return { id, type: 'boundary', position, width: node.width, height: node.height, zIndex: -1, data: { ...node.data }, selected: true };
  return { id, type: 'component', position, data: { ...node.data, label: uniqueLabel(node.data.label, existing), config: node.data.config && { ...node.data.config } }, selected: true };
}

export function newNoteNode(position: { x: number; y: number }): NoteFlowNode {
  return { id: `note-${crypto.randomUUID().slice(0, 8)}`, type: 'note', position, ...NOTE_SIZE, data: { label: '' }, selected: true };
}

export function newBoundaryNode(boundary: BoundaryType, position: { x: number; y: number }, existing: FlowNode[], locale: Locale): BoundaryFlowNode {
  const label = uniqueLabel(boundarySpecs[boundary].label[locale], existing);
  return { id: `boundary-${crypto.randomUUID().slice(0, 8)}`, type: 'boundary', position, ...BOUNDARY_SIZE, zIndex: -1, data: { label, boundary }, selected: true };
}

/** Ids of the nodes whose centre lies inside the boundary. */
export function boundaryMembers(boundary: BoundaryFlowNode, nodes: FlowNode[]): string[] {
  const width = boundary.width ?? BOUNDARY_SIZE.width;
  const height = boundary.height ?? BOUNDARY_SIZE.height;
  return nodes.filter((node) => {
    if (node.id === boundary.id) return false;
    const nodeWidth = node.measured?.width ?? node.width ?? 200;
    const nodeHeight = node.measured?.height ?? node.height ?? 64;
    // A boundary only contains another one that is smaller than itself.
    if (node.type === 'boundary' && nodeWidth * nodeHeight >= width * height) return false;
    const x = node.position.x + nodeWidth / 2 - boundary.position.x;
    const y = node.position.y + nodeHeight / 2 - boundary.position.y;
    return x >= 0 && y >= 0 && x <= width && y <= height;
  }).map((node) => node.id);
}

/** Positions for what travels along with the boundaries being dragged: everything inside them. */
export function carriedPositions(nodes: FlowNode[], moves: Map<string, { x: number; y: number }>): Map<string, { x: number; y: number }> {
  const carried = new Map<string, { x: number; y: number }>();
  for (const boundary of nodes) {
    const next = moves.get(boundary.id);
    if (!next || boundary.type !== 'boundary') continue;
    const dx = next.x - boundary.position.x;
    const dy = next.y - boundary.position.y;
    for (const id of boundaryMembers(boundary, nodes)) {
      // Nodes dragged on their own (multi-selection) already move.
      if (moves.has(id) || carried.has(id)) continue;
      const member = nodes.find((node) => node.id === id)!;
      carried.set(id, { x: member.position.x + dx, y: member.position.y + dy });
    }
  }
  return carried;
}

/** After an automatic layout, redraws each boundary around the components it held before. */
export function refitBoundaries(before: FlowNode[], after: FlowNode[]): FlowNode[] {
  return after.map((node) => {
    if (node.type !== 'boundary') return node;
    const previous = before.find((item) => item.id === node.id) as BoundaryFlowNode;
    const ids = new Set(boundaryMembers(previous, before));
    const members = after.filter((item) => item.type === 'component' && ids.has(item.id));
    if (!members.length) return node;
    const left = Math.min(...members.map((item) => item.position.x)) - 24;
    const top = Math.min(...members.map((item) => item.position.y)) - 54;
    return {
      ...node, position: { x: left, y: top },
      width: Math.max(...members.map((item) => item.position.x + (item.measured?.width ?? 200))) + 24 - left,
      height: Math.max(...members.map((item) => item.position.y + (item.measured?.height ?? 64))) + 24 - top,
    };
  });
}

export interface DesignWarning { id: string; text: string; nodeId?: string; edgeId?: string }

/** Cheap structural hints that help users read their own diagram. */
export function designWarnings(nodes: FlowNode[], edges: FlowEdge[], text: Messages['workspace']['warnings']): DesignWarning[] {
  const warnings: DesignWarning[] = [];
  const components = nodes.filter((node): node is ComponentFlowNode => node.type === 'component');
  const byId = new Map(components.map((node) => [node.id, node]));
  for (const edge of edges) {
    const target = byId.get(edge.target);
    const source = byId.get(edge.source);
    if (target?.data.kind === 'client' && source && source.data.kind !== 'client') {
      warnings.push({ id: `into-client-${edge.id}`, edgeId: edge.id, text: text.intoClient(source.data.label, target.data.label) });
    }
  }
  for (const client of components.filter((node) => node.data.kind === 'client')) {
    if (components.length > 1 && !edges.some((edge) => edge.source === client.id)) {
      warnings.push({ id: `idle-client-${client.id}`, nodeId: client.id, text: text.idleClient(client.data.label) });
    }
  }
  const connected = new Set(edges.flatMap((edge) => [edge.source, edge.target]));
  for (const node of components) {
    if (components.length > 1 && !connected.has(node.id)) warnings.push({ id: `isolated-${node.id}`, nodeId: node.id, text: text.isolated(node.data.label) });
  }
  return warnings;
}
