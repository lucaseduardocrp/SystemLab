import { localized as L, type Localized } from '../i18n/locale';
import type { BoundaryType } from '../types/entities';

export const boundaryTypes = [
  'boundary', 'vpc', 'subnet', 'auto-scaling-group', 'service-domain', 'availability-zone', 'region',
  'k8s-cluster', 'data-center', 'private-network', 'agent-context', 'tool-sandbox',
] as const satisfies readonly BoundaryType[];

export const boundarySpecs: Record<BoundaryType, { label: Localized; color: string }> = {
  boundary: { label: L('Boundary', 'Boundary'), color: '#818cf8' },
  vpc: { label: L('VPC', 'VPC'), color: '#3b82f6' },
  subnet: { label: L('Subnet', 'Subnet'), color: '#14b8a6' },
  'auto-scaling-group': { label: L('Auto Scaling Group', 'Auto Scaling Group'), color: '#f59e0b' },
  'service-domain': { label: L('Domínio de serviço', 'Service Domain'), color: '#22c55e' },
  'availability-zone': { label: L('Zona de disponibilidade', 'Availability Zone'), color: '#f97316' },
  region: { label: L('Região', 'Region'), color: '#a855f7' },
  'k8s-cluster': { label: L('Cluster K8s', 'K8s Cluster'), color: '#0ea5e9' },
  'data-center': { label: L('Data Center', 'Data Center'), color: '#64748b' },
  'private-network': { label: L('Rede privada', 'Private Network'), color: '#ec4899' },
  'agent-context': { label: L('Contexto do agente', 'Agent Context'), color: '#c084fc' },
  'tool-sandbox': { label: L('Sandbox de ferramentas', 'Tool Sandbox'), color: '#fb7185' },
};
