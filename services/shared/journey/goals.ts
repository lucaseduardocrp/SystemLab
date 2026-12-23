import { localized as l, type Localized } from '../i18n/locale';

// What a learner can aim for. A goal maps onto the subjects of the library (the `categories` of the app); the
// screens turn it into a path through the content.

/** Its path is not made of subjects: it comes from the learner's career transition plan. */
export const TRANSITION_GOAL = 'transition';
export type GoalId = 'architecture' | 'cybersecurity' | 'devops' | 'networking' | 'algorithms' | 'certifications';

export interface GoalDef {
  id: GoalId;
  title: Localized;
  summary: Localized;
  /** Subjects (category ids) whose content the goal's path is made of. */
  categories: string[];
  /** Only the modules that prepare for an exam. */
  certificationsOnly?: boolean;
}

export const GOALS: readonly GoalDef[] = [
  { id: 'architecture', categories: ['system-design'], title: l('Arquitetura de sistemas', 'Systems architecture'), summary: l('Escala, dados, transações e design de sistemas distribuídos.', 'Scale, data, transactions and distributed systems design.') },
  { id: 'cybersecurity', categories: ['cybersecurity'], title: l('Cibersegurança', 'Cybersecurity'), summary: l('Fundamentos, segurança web, ataque e defesa.', 'Foundations, web security, offence and defence.') },
  { id: 'devops', categories: ['devsecops'], title: l('DevOps e Cloud', 'DevOps & Cloud'), summary: l('Pipelines, containers, Kubernetes, IaC e nuvem.', 'Pipelines, containers, Kubernetes, IaC and cloud.') },
  { id: 'networking', categories: ['infrastructure'], title: l('Redes e Linux', 'Networking & Linux'), summary: l('Do servidor Linux à rede entre máquinas e ao HTTP.', 'From the Linux server to the network and HTTP.') },
  { id: 'algorithms', categories: ['programming'], title: l('Algoritmos e programação', 'Algorithms & programming'), summary: l('Estruturas de dados, algoritmos e concorrência.', 'Data structures, algorithms and concurrency.') },
  { id: 'certifications', categories: ['cybersecurity', 'devsecops'], certificationsOnly: true, title: l('Certificações', 'Certifications'), summary: l('Preparação para Security+, CISSP, OSCP, AWS/Azure, CKS e outras.', 'Prep for Security+, CISSP, OSCP, AWS/Azure, CKS and more.') },
];

export const GOAL_IDS: readonly GoalId[] = GOALS.map((goal) => goal.id);
export const MAX_GOALS = 4;
export const isGoalId = (value: unknown): value is GoalId | typeof TRANSITION_GOAL => typeof value === 'string' && (value === TRANSITION_GOAL || (GOAL_IDS as readonly string[]).includes(value));
export const goalDef = (id: string): GoalDef | undefined => GOALS.find((goal) => goal.id === id);
