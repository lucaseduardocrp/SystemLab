import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addEdge, applyEdgeChanges, applyNodeChanges, useReactFlow, type Connection, type EdgeChange, type NodeChange } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { layeredLayout } from '@shared/engine/graph';
import type { Locale } from '@shared/i18n/locale';
import type { BoundaryType, Design } from '../types';
import type { EdgePatch } from './CanvasEditor';
import { carriedPositions, decorateEdge, duplicateNode, newBoundaryNode, newComponentNode, newNoteNode, refitBoundaries, toFlow, type AddKind, type ComponentNodeData, type FlowEdge, type FlowNode } from './designModel';

export interface CanvasSelection { nodeId?: string; edgeId?: string }

/**
 * The editable state of a diagram and everything that can be done to it, shared by the workspace and
 * the interview. `onChange` is told whenever the design itself (not the selection) changes. Must be
 * used inside a ReactFlowProvider.
 */
export function useDesignCanvas(design: Design, locale: Locale, onChange: () => void) {
  const { fitView } = useReactFlow();
  const initialFlow = useMemo(() => toFlow(design), [design]);
  const [nodes, setNodes] = useState<FlowNode[]>(initialFlow.nodes);
  const [edges, setEdges] = useState<FlowEdge[]>(initialFlow.edges);
  const [selection, setSelection] = useState<CanvasSelection>({});
  const edgesRef = useRef(edges);
  edgesRef.current = edges;
  const changeRef = useRef(onChange);
  changeRef.current = onChange;
  const changed = useCallback(() => changeRef.current(), []);

  const onNodesChange = useCallback((changes: NodeChange<FlowNode>[]) => {
    setNodes((current) => {
      // Dragging a boundary takes its contents along. Resizing also moves it, but carries no `dragging` flag.
      const moves = new Map(changes.flatMap((change) => change.type === 'position' && change.dragging !== undefined && change.position ? [[change.id, change.position] as const] : []));
      const carried = carriedPositions(current, moves);
      const next = applyNodeChanges(changes, current);
      return carried.size ? next.map((node) => carried.has(node.id) ? { ...node, position: carried.get(node.id)! } : node) : next;
    });
    // While dragging only the positions move; mark the design dirty once, when the drag ends.
    if (changes.some((change) => change.type === 'dimensions' ? change.resizing === false : change.type !== 'select' && !(change.type === 'position' && change.dragging))) changed();
  }, [changed]);

  const onEdgesChange = useCallback((changes: EdgeChange<FlowEdge>[]) => {
    setEdges((current) => applyEdgeChanges(changes, current));
    if (changes.some((change) => change.type !== 'select')) changed();
  }, [changed]);

  const onConnect = useCallback((connection: Connection) => {
    if (connection.source === connection.target) return;
    setEdges((current) => addEdge(decorateEdge({ ...connection, id: `e-${crypto.randomUUID().slice(0, 8)}`, data: {} }), current));
    changed();
  }, [changed]);

  /** `variant` is the technology of a component, or the type of a boundary. */
  const onAdd = useCallback((kind: AddKind, position: { x: number; y: number }, variant?: string) => {
    setNodes((current) => [...current.map((node) => node.selected ? { ...node, selected: false } : node), kind === 'note' ? newNoteNode(position)
      : kind === 'boundary' ? newBoundaryNode((variant ?? 'boundary') as BoundaryType, position, current, locale)
        : newComponentNode(kind, position, current, variant)]);
    setEdges((current) => current.map((edge) => edge.selected ? { ...edge, selected: false } : edge));
    changed();
  }, [changed, locale]);

  const onNodeChange = useCallback((id: string, patch: Partial<ComponentNodeData>) => {
    setNodes((current) => current.map((node) => {
      if (node.id !== id) return node;
      if (node.type !== 'component') return { ...node, data: { ...node.data, ...patch } } as FlowNode;
      // A technology and its options only make sense for the kind they were picked for.
      const kindChanged = patch.kind !== undefined && patch.kind !== node.data.kind;
      return { ...node, data: { ...node.data, ...(kindChanged ? { tech: undefined, config: undefined } : {}), ...patch } };
    }));
    changed();
  }, [changed]);

  const onDuplicate = useCallback((nodeId: string) => {
    setNodes((current) => {
      const original = current.find((node) => node.id === nodeId);
      if (!original) return current;
      return [...current.map((node) => node.selected ? { ...node, selected: false } : node), duplicateNode(original, current)];
    });
    changed();
  }, [changed]);

  const onDisconnect = useCallback((nodeId: string) => {
    setEdges((current) => current.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
    changed();
  }, [changed]);

  const onInspect = useCallback(({ nodeId, edgeId }: CanvasSelection) => {
    setNodes((current) => current.map((node) => node.selected === (node.id === nodeId) ? node : { ...node, selected: node.id === nodeId }));
    setEdges((current) => current.map((edge) => edge.selected === (edge.id === edgeId) ? edge : { ...edge, selected: edge.id === edgeId }));
    setSelection({ nodeId, edgeId });
  }, []);

  const onEdgeChange = useCallback((id: string, patch: EdgePatch) => {
    setEdges((current) => current.map((edge) => {
      if (edge.id !== id) return edge;
      const protocol = patch.protocol === undefined ? edge.data?.protocol : patch.protocol ?? undefined;
      const next = decorateEdge({ ...edge, label: patch.label ?? edge.label, data: { ...edge.data, async: patch.async ?? edge.data?.async, protocol } });
      return patch.reverse ? { ...next, source: edge.target, target: edge.source, sourceHandle: undefined, targetHandle: undefined } : next;
    }));
    changed();
  }, [changed]);

  const onLayout = useCallback(() => {
    setNodes((current) => {
      const components = current.filter((node) => node.type === 'component');
      const positions = layeredLayout(components.map((node) => node.id), edgesRef.current);
      const notes = current.filter((node) => node.type === 'note');
      const bottom = Math.max(0, ...[...positions.values()].map((position) => position.y)) + 160;
      return refitBoundaries(current, current.map((node) => node.type === 'component' ? { ...node, position: positions.get(node.id) ?? node.position }
        : node.type === 'note' ? { ...node, position: { x: notes.indexOf(node) * 240, y: bottom } } : node));
    });
    changed();
    window.setTimeout(() => void fitView({ padding: 0.25, minZoom: 0.65, maxZoom: 1.15, duration: 300 }), 50);
  }, [fitView, changed]);

  const onDelete = useCallback(({ nodeId, edgeId }: CanvasSelection) => {
    if (nodeId) {
      setNodes((current) => current.filter((node) => node.id !== nodeId));
      setEdges((current) => current.filter((edge) => edge.source !== nodeId && edge.target !== nodeId));
    }
    if (edgeId) setEdges((current) => current.filter((edge) => edge.id !== edgeId));
    setSelection({});
    changed();
  }, [changed]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]');
      if (!typing && selection.nodeId && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') { event.preventDefault(); onDuplicate(selection.nodeId); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selection.nodeId, onDuplicate]);

  const editorProps = {
    nodes, edges, onNodesChange, onEdgesChange, onConnect, onAdd, onSelectionChange: setSelection, onLayout,
    onNodeChange, onEdgeChange, onDelete, onDuplicate, onDisconnect, onInspect,
  };
  return { nodes, edges, setNodes, setEdges, selection, setSelection, editorProps, onNodeChange, onEdgeChange, onDelete };
}
