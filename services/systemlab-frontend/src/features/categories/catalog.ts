// The subject each piece of content belongs to. Every screen of a subject is reached through it.
import { dsaProblems } from '@shared/dsa';
import type { Localized } from '@shared/i18n/locale';
import { localized as l } from '@shared/i18n/locale';
import { labs } from '@shared/lab';
import type { LabCategory } from '@shared/lab/types';

export type CategoryId = 'system-design' | 'programming' | 'infrastructure' | 'devsecops' | 'cybersecurity';
export type ContentKind = 'tracks' | 'labs' | 'design' | 'projects' | 'dsa' | 'learn';

export interface Category {
  id: CategoryId;
  title: Localized;
  summary: Localized;
  tracks: string[];
  labs: LabCategory[];
  projects: string[];
  /** System design problems. One that is in no list (a Hub pack) belongs to system design. */
  design: string[];
}

export const categories: Category[] = [
  {
    id: 'system-design',
    title: l('System Design e Arquitetura', 'System Design & Architecture'),
    summary: l('Escala, dados, transações e arquitetura de sistemas distribuídos.', 'Scale, data, transactions and distributed systems architecture.'),
    tracks: ['transactions-acid', 'scalability-lb', 'system-architecture', 'distributed-transactions', 'monolith-migration'],
    labs: [],
    projects: ['rate-limiter', 'room-booking', 'bank-ledger', 'load-balancer', 'order-saga', 'strangler-facade'],
    design: [
      'url-shortener', 'rate-limiter', 'twitter-feed', 'chat', 'video-streaming', 'notification-service', 'ride-sharing', 'web-crawler',
      'payment-system', 'pastebin', 'leaderboard', 'autocomplete', 'distributed-cache', 'ticketmaster', 'file-sync', 'metrics-monitoring',
      'world-cup-scoreboard', 'sse-notifications', 'dual-write', 'cqrs-orders', 'order-saga', 'global-load-balancing', 'password-auth',
      'event-driven-commerce', 'sharding-social', 'polyglot-marketplace', 'million-users', 'cache-aside', 'modular-monolith', 'strangler-migration',
    ],
  },
  {
    id: 'programming',
    title: l('Algoritmos e Programação', 'Algorithms & Programming'),
    summary: l('Estruturas de dados, algoritmos e concorrência.', 'Data structures, algorithms and concurrency.'),
    tracks: ['processors-concurrency'],
    labs: [],
    projects: ['parcel-search', 'job-pool'],
    design: [],
  },
  {
    id: 'infrastructure',
    title: l('Redes e Linux', 'Networking & Linux'),
    summary: l('Do servidor Linux à rede entre máquinas e ao HTTP.', 'From the Linux server to the network between machines and HTTP.'),
    tracks: ['networks-http'],
    labs: ['linux', 'network'],
    projects: ['http-router'],
    design: [],
  },
  {
    id: 'devsecops',
    title: l('DevSecOps e Cloud', 'DevSecOps & Cloud'),
    summary: l('Pipelines, containers, infraestrutura como código e nuvem.', 'Pipelines, containers, infrastructure as code and cloud.'),
    tracks: ['devsecops-pipeline', 'ci-cd-testing', 'iac-cloud-security', 'container-k8s-security', 'devsecops-architecture', 'cert-devsecops', 'cert-cloud-security'],
    labs: ['devsecops'],
    projects: ['pipeline-gate', 'dockerfile-lint', 'k8s-auditor', 'netpol-simulator', 'terraform-guard', 'sbom-gate', 'secret-scanner', 'canary-controller', 'iam-simulator', 'actions-hardener'],
    design: ['secure-cicd-platform', 'secrets-management-platform', 'supply-chain-security', 'zero-trust-k8s-platform', 'cloud-landing-zone'],
  },
  {
    id: 'cybersecurity',
    title: l('Cibersegurança', 'Cybersecurity'),
    summary: l('Fundamentos, segurança web, ataque, defesa e certificações.', 'Foundations, web security, offence, defence and certifications.'),
    tracks: ['security-foundations', 'crypto-authentication', 'network-security', 'web-app-security', 'pentest-methodology', 'secure-engineering', 'offensive-security', 'blue-team-forensics', 'cert-security-plus', 'cert-pentest', 'cert-cissp'],
    labs: ['offensive', 'defensive'],
    projects: ['input-guard', 'auth-guard', 'log-hunter'],
    design: ['security-telemetry-pipeline'],
  },
];

const FALLBACK: CategoryId = 'system-design';

export const category = (id: string): Category | undefined => categories.find((item) => item.id === id);

export function categoryOf(kind: ContentKind, id: string): CategoryId {
  if (kind === 'dsa') return 'programming';
  if (kind === 'learn') return 'system-design';
  const found = categories.find((item) => {
    if (kind !== 'labs') return item[kind].includes(id);
    const lab = labs.find((entry) => entry.slug === id);
    // The sandbox is not a lab of the catalog: it lives with the network.
    return item.labs.includes(lab?.category ?? 'network');
  });
  return found?.id ?? FALLBACK;
}

/** The tab of a subject that lists this content: where "back" goes. */
export const categoryPath = (kind: ContentKind, id: string): string => `/categories/${categoryOf(kind, id)}?tab=${kind}`;

/** The content of a subject, by kind. Articles have no progress and are not listed here. */
export const categoryLabs = (item: Category) => labs.filter((lab) => item.labs.includes(lab.category));
export const categoryDsa = (item: Category) => (item.id === 'programming' ? dsaProblems : []);
