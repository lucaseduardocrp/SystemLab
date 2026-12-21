import { useMemo, useState } from 'react';
import { applyNodeChanges, Background, BackgroundVariant, Controls, ReactFlow, ReactFlowProvider } from '@xyflow/react';
import { Eye, X } from 'lucide-react';
import { referenceSolution } from '@shared/catalog/solutions';
import { Button } from '../components/ui';
import { useI18n } from '../i18n';
import { useTheme } from '../theme/theme';
import { readCanvasColors } from './canvasColors';
import { toFlow, type FlowEdge, type FlowNode } from './designModel';
import { EdgeMarkers, edgeTypes } from './edges';
import { nodeTypes, ReadOnlyContext } from './nodes';

/** The problem's reference architecture, drawn with the canvas components but not editable. */
export function SolutionView({ problemId, revealed, onReveal }: { problemId: string; revealed: boolean; onReveal: () => void }) {
  const { t } = useI18n();
  const solution = useMemo(() => referenceSolution(problemId), [problemId]);
  if (!solution) return <div className="solution-gate"><p>{t.solution.unavailable}</p></div>;
  if (!revealed) {
    return (
      <div className="solution-gate">
        <strong>{t.solution.title}</strong>
        <p>{t.solution.spoiler}</p>
        <Button variant="primary" onClick={onReveal}><Eye size={14} />{t.solution.reveal}</Button>
      </div>
    );
  }
  // Its own provider keeps this diagram apart from the user's canvas.
  return <ReactFlowProvider><Diagram solution={solution} /></ReactFlowProvider>;
}

function Diagram({ solution }: { solution: NonNullable<ReturnType<typeof referenceSolution>> }) {
  const { t } = useI18n();
  const { resolved } = useTheme();
  const canvasColors = useMemo(() => readCanvasColors(resolved), [resolved]);
  const flow = useMemo(() => toFlow(solution.design), [solution]);
  const [selected, setSelected] = useState<string | null>(null);
  // React Flow reports measured sizes through changes; keeping them in state is what makes edges render.
  const [nodes, setNodes] = useState<FlowNode[]>(flow.nodes);
  const node = nodes.find((item) => item.id === selected);
  return (
    <div className="solution-view">
      <EdgeMarkers />
      <ReadOnlyContext.Provider value>
        <ReactFlow<FlowNode, FlowEdge>
          nodes={nodes}
          edges={flow.edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={(changes) => setNodes((current) => applyNodeChanges(changes, current))}
          onNodeClick={(_, clicked) => setSelected(clicked.type === 'component' ? clicked.id : null)}
          onPaneClick={() => setSelected(null)}
          nodesDraggable={false}
          nodesConnectable={false}
          deleteKeyCode={null}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          minZoom={0.2}
          maxZoom={2}
          proOptions={{ hideAttribution: true }}
          colorMode={resolved}
        >
          <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} color={canvasColors.dot} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </ReadOnlyContext.Provider>
      <aside className="solution-card">
        {node?.type === 'component' ? (
          <>
            <div className="solution-card-head"><strong>{node.data.label}</strong><button className="icon-btn" onClick={() => setSelected(null)} aria-label={t.common.close}><X size={14} /></button></div>
            <p>{node.data.notes}</p>
          </>
        ) : (
          <>
            <strong>{t.solution.decisions}</strong>
            <ul>{solution.decisions.map((decision) => <li key={decision}>{decision}</li>)}</ul>
            <small>{t.solution.hint}</small>
          </>
        )}
      </aside>
    </div>
  );
}
