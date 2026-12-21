import { designSchema } from '@shared/schemas/validation';
import { describe, expect, it } from 'vitest';
import { fromFlow, newComponentNode, toFlow, carriedPositions } from './designModel';
import type { Design } from '../types';

const design: Design = {
  nodes: [
    { id: 'client', type: 'component', position: { x: 0, y: 0 }, data: { kind: 'client', label: 'Client', replicas: 1 } },
    { id: 'api', type: 'component', position: { x: 240, y: 0 }, data: { kind: 'service', label: 'API', replicas: 3, notes: 'stateless' } },
    { id: 'note-1', type: 'note', position: { x: 0, y: 200 }, data: { label: 'Cache-aside com TTL' } },
  ],
  edges: [
    { id: 'e1', source: 'client', target: 'api', label: 'HTTPS' },
    { id: 'e2', source: 'api', target: 'client', async: true },
  ],
  mermaid: '',
  notes: '',
};

describe('designModel', () => {
  it('round-trips a saved design through the React Flow representation', () => {
    const flow = toFlow(design);
    expect(flow.edges[1].animated).toBe(true);
    expect(fromFlow(flow.nodes, flow.edges)).toEqual({ nodes: design.nodes, edges: design.edges });
  });

  it('gives new components unique labels', () => {
    const { nodes } = toFlow(design);
    const first = newComponentNode('service', { x: 0, y: 0 }, nodes);
    const second = newComponentNode('service', { x: 0, y: 0 }, [...nodes, first]);
    expect([first.data.label, second.data.label]).toEqual(['Service', 'Service 2']);
  });
});

describe('boundaries', () => {
  const design: Design = {
    nodes: [
      { id: 'b', type: 'boundary', position: { x: 0, y: 0 }, width: 400, height: 300, data: { label: 'VPC', boundary: 'vpc' } },
      { id: 'in', type: 'component', position: { x: 40, y: 60 }, data: { kind: 'service', label: 'In', replicas: 2 } },
      { id: 'out', type: 'component', position: { x: 900, y: 60 }, data: { kind: 'sql', label: 'Out', replicas: 1 } },
      { id: 'n', type: 'note', position: { x: 100, y: 120 }, width: 160, height: 100, data: { label: 'why', color: 'pink' } },
    ],
    edges: [], mermaid: '', notes: '',
  };

  it('survive a round trip and pass validation', () => {
    const flow = toFlow(design);
    expect(fromFlow(flow.nodes, flow.edges).nodes).toEqual([design.nodes[0], design.nodes[1], design.nodes[2], design.nodes[3]]);
    expect(designSchema.parse(design).nodes).toEqual(design.nodes);
  });

  it('carry what is inside them when dragged, and nothing else', () => {
    const { nodes } = toFlow(design);
    const carried = carriedPositions(nodes, new Map([['b', { x: 10, y: 20 }]]));
    expect([...carried]).toEqual([['in', { x: 50, y: 80 }], ['n', { x: 110, y: 140 }]]);
  });
});
