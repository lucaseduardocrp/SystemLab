// Machines and virtual networks drawn with React Flow; editable only in the free lab.
import '@xyflow/react/dist/style.css';
import { Background, Controls, Handle, Position, ReactFlow, ReactFlowProvider, type Connection, type Edge, type Node, type NodeChange, type NodeProps } from '@xyflow/react';
import { Network, Server } from 'lucide-react';
import { useTheme } from '../../theme/theme';

export interface TopologyMachine { key: string; name: string; detail: string; links: { network: string; label: string }[] }
export interface TopologyNetwork { key: string; name: string; detail: string }

type BoxData = { name: string; detail: string };
type MachineNode = Node<BoxData, 'machine'>;
type NetworkNode = Node<BoxData, 'network'>;

function Machine({ data, selected }: NodeProps<MachineNode>) {
  return (
    <div className={`lab-node${selected ? ' selected' : ''}`}>
      <Server size={14} />
      <div><strong>{data.name}</strong><small>{data.detail}</small></div>
      <Handle type="source" position={Position.Top} id="top" />
      <Handle type="source" position={Position.Bottom} id="bottom" />
    </div>
  );
}

function Lan({ data, selected }: NodeProps<NetworkNode>) {
  return (
    <div className={`lab-node lab-node-network${selected ? ' selected' : ''}`}>
      <Network size={14} />
      <div><strong>{data.name}</strong><small>{data.detail}</small></div>
      <Handle type="target" position={Position.Top} id="top" />
      <Handle type="target" position={Position.Bottom} id="bottom" />
    </div>
  );
}

const nodeTypes = { machine: Machine, network: Lan };
const COLUMN = 190;
const ROW = 140;

export type Positions = Record<string, { x: number; y: number }>;

/** Networks in a middle row, machines alternating above and below. */
export function layout(machines: TopologyMachine[], networks: TopologyNetwork[]): Positions {
  const width = Math.max(Math.ceil(machines.length / 2), networks.length, 1) * COLUMN;
  const spread = (count: number, index: number) => (width / Math.max(1, count)) * (index + 0.5) - COLUMN / 2;
  const above = Math.ceil(machines.length / 2);
  return Object.fromEntries([
    ...networks.map((network, index) => [network.key, { x: spread(networks.length, index), y: ROW }]),
    ...machines.map((machine, index) => [machine.key, index % 2 === 0
      ? { x: spread(above, index / 2), y: 0 }
      : { x: spread(machines.length - above, (index - 1) / 2), y: ROW * 2 }]),
  ]);
}

interface Props {
  machines: TopologyMachine[];
  networks: TopologyNetwork[];
  positions?: Positions;
  selected?: string | null;
  onSelect?: (key: string | null) => void;
  /** Present in the editor: nodes can be dragged and connected. */
  onConnect?: (machineKey: string, networkKey: string) => void;
  onDisconnect?: (machineKey: string, networkKey: string) => void;
  onMove?: (key: string, position: { x: number; y: number }) => void;
}

export function TopologyView({ machines, networks, positions, selected, onSelect, onConnect, onDisconnect, onMove }: Props) {
  const { resolved } = useTheme();
  const editable = Boolean(onConnect);
  const automatic = layout(machines, networks);
  const at = (key: string) => positions?.[key] ?? automatic[key];
  const nodes: (MachineNode | NetworkNode)[] = [
    ...machines.map((machine): MachineNode => ({ id: machine.key, type: 'machine', position: at(machine.key), selected: selected === machine.key, data: { name: machine.name, detail: machine.detail } })),
    ...networks.map((network): NetworkNode => ({ id: network.key, type: 'network', position: at(network.key), selected: selected === network.key, data: { name: network.name, detail: network.detail } })),
  ];
  const edges: Edge[] = machines.flatMap((machine) => machine.links.map((link) => {
    const above = at(machine.key).y <= at(link.network).y;
    return {
      id: `${machine.key}>${link.network}`, source: machine.key, target: link.network,
      sourceHandle: above ? 'bottom' : 'top', targetHandle: above ? 'top' : 'bottom', label: link.label, type: 'straight',
    };
  }));
  const changes = (list: NodeChange[]) => {
    for (const change of list) if (change.type === 'position' && change.position) onMove?.(change.id, change.position);
  };

  return (
    <div className="lab-topology" data-testid="lab-topology">
      <ReactFlowProvider>
        <ReactFlow
          nodes={nodes} edges={edges} nodeTypes={nodeTypes} colorMode={resolved} fitView fitViewOptions={{ padding: 0.2, maxZoom: 1.2 }}
          nodesDraggable={editable} nodesConnectable={editable} elementsSelectable={Boolean(onSelect)}
          onNodesChange={changes}
          onNodeClick={(_event, node) => onSelect?.(node.id)}
          onPaneClick={() => onSelect?.(null)}
          onConnect={(connection: Connection) => onConnect?.(connection.source, connection.target)}
          onEdgesDelete={(removed) => removed.forEach((edge) => onDisconnect?.(edge.source, edge.target))}
          proOptions={{ hideAttribution: true }}
        >
          <Background />
          <Controls showInteractive={false} />
        </ReactFlow>
      </ReactFlowProvider>
    </div>
  );
}
