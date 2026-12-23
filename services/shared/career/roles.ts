// The roles a career transition goes between. A role is what someone in it is expected to know, in the skills of
// the skill graph (0 to 100). They are SystemLab's own reading of what job descriptions commonly ask for, used to
// order study; they are not an official ladder of any company.
import { localized as t, type Localized } from '../i18n/locale';

export type RoleGroup = 'engineering' | 'cloud' | 'security' | 'infrastructure' | 'other';
export type Seniority = 'junior' | 'mid' | 'senior';
export const seniorities: Seniority[] = ['junior', 'mid', 'senior'];

export interface CareerRole {
  id: string;
  group: RoleGroup;
  title: Localized;
  skills: Record<string, number>;
  /** Only roles the content can prepare for are offered as a destination. */
  target?: {
    /** What the work is, in one sentence. */
    summary: Localized;
    /** What usually has to be shown to be hired. */
    proof: Localized[];
    /** Certification-prep modules, the most useful first. */
    certifications: string[];
  };
}

export const careerRoles: CareerRole[] = [
  // ── Engineering ──
  {
    id: 'backend', group: 'engineering', title: t('Engenheiro de Software Back-end', 'Back-end Software Engineer'),
    skills: { 'networks-http': 65, 'processors-concurrency': 55, 'transactions-acid': 65, 'scalability-lb': 50, 'system-architecture': 55, 'distributed-transactions': 35, 'secure-engineering': 35, 'web-app-security': 30, 'crypto-authentication': 40, 'ci-cd-testing': 45, 'container-k8s-security': 25 },
    target: {
      summary: t('Constrói e opera APIs, dados e integrações.', 'Builds and runs APIs, data and integrations.'),
      proof: [t('Um serviço seu com testes, banco e deploy', 'A service of your own with tests, a database and deployment'), t('Saber explicar transações, filas e falhas', 'Being able to explain transactions, queues and failures')],
      certifications: [],
    },
  },
  { id: 'frontend', group: 'engineering', title: t('Engenheiro de Software Front-end', 'Front-end Software Engineer'), skills: { 'networks-http': 50, 'web-app-security': 30, 'ci-cd-testing': 40, 'secure-engineering': 20, 'crypto-authentication': 25, 'system-architecture': 25 } },
  { id: 'fullstack', group: 'engineering', title: t('Engenheiro de Software Full-stack', 'Full-stack Software Engineer'), skills: { 'networks-http': 60, 'processors-concurrency': 40, 'transactions-acid': 50, 'scalability-lb': 35, 'system-architecture': 45, 'web-app-security': 35, 'crypto-authentication': 35, 'secure-engineering': 30, 'ci-cd-testing': 45 } },
  { id: 'mobile', group: 'engineering', title: t('Engenheiro de Software Mobile', 'Mobile Software Engineer'), skills: { 'networks-http': 50, 'processors-concurrency': 45, 'crypto-authentication': 30, 'secure-engineering': 25, 'ci-cd-testing': 40, 'system-architecture': 30 } },
  { id: 'qa', group: 'engineering', title: t('Engenheiro de Qualidade (QA)', 'Quality Engineer (QA)'), skills: { 'networks-http': 45, 'ci-cd-testing': 60, 'web-app-security': 25, 'secure-engineering': 20 } },
  { id: 'data', group: 'engineering', title: t('Engenheiro ou Cientista de Dados', 'Data Engineer or Scientist'), skills: { 'transactions-acid': 55, 'scalability-lb': 40, 'processors-concurrency': 35, 'system-architecture': 35, 'iac-cloud-security': 25, 'networks-http': 30 } },
  {
    id: 'architect', group: 'engineering', title: t('Arquiteto de Software', 'Software Architect'),
    skills: { 'networks-http': 75, 'processors-concurrency': 65, 'transactions-acid': 75, 'scalability-lb': 80, 'system-architecture': 85, 'distributed-transactions': 75, 'monolith-migration': 70, 'secure-engineering': 55, 'crypto-authentication': 50, 'iac-cloud-security': 45 },
    target: {
      summary: t('Decide a estrutura de sistemas e responde pelos trade-offs.', 'Decides the structure of systems and answers for the trade-offs.'),
      proof: [t('Decisões registradas (ADRs) com alternativas e custo', 'Recorded decisions (ADRs) with alternatives and cost'), t('Defender um desenho sob perguntas difíceis', 'Defending a design under hard questions')],
      certifications: ['cert-cloud-security'],
    },
  },
  // ── Cloud and platform ──
  {
    id: 'devops', group: 'cloud', title: t('Engenheiro DevOps / SRE', 'DevOps / SRE Engineer'),
    skills: { 'networks-http': 65, 'scalability-lb': 60, 'ci-cd-testing': 75, 'devsecops-pipeline': 50, 'iac-cloud-security': 70, 'container-k8s-security': 70, 'network-security': 40, 'security-foundations': 40, 'system-architecture': 45 },
    target: {
      summary: t('Automatiza entrega, infraestrutura e confiabilidade.', 'Automates delivery, infrastructure and reliability.'),
      proof: [t('Pipeline completo com rollback', 'A full pipeline with rollback'), t('Infraestrutura como código revisável', 'Reviewable infrastructure as code'), t('Um SLO medido e um incidente explicado', 'A measured SLO and an explained incident')],
      certifications: ['cert-devsecops'],
    },
  },
  {
    id: 'devsecops', group: 'cloud', title: t('Engenheiro DevSecOps', 'DevSecOps Engineer'),
    skills: { 'security-foundations': 60, 'networks-http': 55, 'secure-engineering': 65, 'web-app-security': 55, 'devsecops-pipeline': 80, 'ci-cd-testing': 75, 'iac-cloud-security': 70, 'container-k8s-security': 75, 'crypto-authentication': 50, 'devsecops-architecture': 60 },
    target: {
      summary: t('Coloca segurança dentro do pipeline e da plataforma.', 'Puts security inside the pipeline and the platform.'),
      proof: [t('Pipeline com SAST, SCA, segredos e SBOM que não trava o time', 'A pipeline with SAST, SCA, secrets and SBOM that does not block the team'), t('Política como código em Kubernetes ou Terraform', 'Policy as code on Kubernetes or Terraform')],
      certifications: ['cert-devsecops'],
    },
  },
  {
    id: 'cloud-security', group: 'security', title: t('Engenheiro de Segurança em Nuvem', 'Cloud Security Engineer'),
    skills: { 'security-foundations': 65, 'networks-http': 55, 'network-security': 60, 'crypto-authentication': 60, 'iac-cloud-security': 80, 'container-k8s-security': 65, 'devsecops-pipeline': 50, 'blue-team-forensics': 40, 'devsecops-architecture': 50 },
    target: {
      summary: t('Protege contas, identidades, redes e dados na nuvem.', 'Protects accounts, identities, networks and data in the cloud.'),
      proof: [t('Landing zone com menor privilégio e auditoria', 'A landing zone with least privilege and auditing'), t('Achar e corrigir exposição real em IaC', 'Finding and fixing real exposure in IaC')],
      certifications: ['cert-cloud-security'],
    },
  },
  // ── Security ──
  {
    id: 'appsec', group: 'security', title: t('Engenheiro de Segurança de Aplicações (AppSec)', 'Application Security Engineer (AppSec)'),
    skills: { 'security-foundations': 65, 'networks-http': 65, 'crypto-authentication': 70, 'web-app-security': 85, 'secure-engineering': 80, 'pentest-methodology': 50, 'devsecops-pipeline': 60, 'ci-cd-testing': 45 },
    target: {
      summary: t('Encontra e previne falhas no software junto com os times de produto.', 'Finds and prevents flaws in software, together with product teams.'),
      proof: [t('Modelagem de ameaças de um sistema real', 'A threat model of a real system'), t('Revisão de código com falhas explicadas e corrigidas', 'A code review with flaws explained and fixed')],
      certifications: ['cert-security-plus', 'cert-devsecops'],
    },
  },
  {
    id: 'pentester', group: 'security', title: t('Pentester / Segurança Ofensiva', 'Penetration Tester / Offensive Security'),
    skills: { 'security-foundations': 65, 'networks-http': 65, 'network-security': 70, 'web-app-security': 80, 'pentest-methodology': 85, 'offensive-security': 80, 'crypto-authentication': 50 },
    target: {
      summary: t('Ataca sistemas com autorização e explica como corrigi-los.', 'Attacks systems with permission and explains how to fix them.'),
      proof: [t('Relatórios de pentest de laboratórios, com impacto e correção', 'Pentest reports from labs, with impact and fixes'), t('Metodologia repetível, não só ferramentas', 'A repeatable method, not just tools')],
      certifications: ['cert-pentest', 'cert-security-plus'],
    },
  },
  {
    id: 'soc', group: 'security', title: t('Analista de SOC / Blue Team', 'SOC Analyst / Blue Team'),
    skills: { 'security-foundations': 70, 'networks-http': 50, 'network-security': 70, 'blue-team-forensics': 80, 'crypto-authentication': 40, 'offensive-security': 35 },
    target: {
      summary: t('Detecta, investiga e responde a incidentes.', 'Detects, investigates and responds to incidents.'),
      proof: [t('Investigação documentada com linha do tempo', 'A documented investigation with a timeline'), t('Regras de detecção com falsos positivos medidos', 'Detection rules with measured false positives')],
      certifications: ['cert-security-plus'],
    },
  },
  {
    id: 'security-engineer', group: 'security', title: t('Engenheiro de Segurança (generalista)', 'Security Engineer (generalist)'),
    skills: { 'security-foundations': 75, 'networks-http': 60, 'network-security': 70, 'crypto-authentication': 65, 'web-app-security': 60, 'secure-engineering': 65, 'blue-team-forensics': 55, 'iac-cloud-security': 50, 'devsecops-pipeline': 50 },
    target: {
      summary: t('Projeta e mantém os controles de segurança da empresa.', "Designs and maintains the company's security controls."),
      proof: [t('Um controle desenhado, implantado e medido', 'A control designed, rolled out and measured'), t('Priorizar risco com o negócio', 'Prioritising risk with the business')],
      certifications: ['cert-security-plus', 'cert-cissp'],
    },
  },
  {
    id: 'grc', group: 'security', title: t('Governança, Risco e Conformidade (GRC)', 'Governance, Risk and Compliance (GRC)'),
    skills: { 'security-foundations': 80, 'crypto-authentication': 45, 'network-security': 45, 'secure-engineering': 45, 'blue-team-forensics': 40 },
    target: {
      summary: t('Traduz risco técnico em política, evidência e decisão.', 'Turns technical risk into policy, evidence and decisions.'),
      proof: [t('Registro de riscos com tratamento e dono', 'A risk register with treatment and owner'), t('Mapear controles a uma norma', 'Mapping controls to a standard')],
      certifications: ['cert-security-plus', 'cert-cissp'],
    },
  },
  // ── Infrastructure ──
  { id: 'sysadmin', group: 'infrastructure', title: t('Administrador de Sistemas', 'Systems Administrator'), skills: { 'networks-http': 55, 'network-security': 50, 'security-foundations': 40, 'iac-cloud-security': 30, 'container-k8s-security': 25, 'blue-team-forensics': 25 } },
  {
    id: 'network', group: 'infrastructure', title: t('Engenheiro de Redes', 'Network Engineer'),
    skills: { 'networks-http': 75, 'network-security': 70, 'security-foundations': 45, 'crypto-authentication': 40, 'scalability-lb': 40 },
    target: {
      summary: t('Projeta, segmenta e opera redes.', 'Designs, segments and operates networks.'),
      proof: [t('Topologia com roteamento, VPN e segmentação funcionando', 'A working topology with routing, VPN and segmentation'), t('Diagnóstico com captura de pacotes', 'Diagnosis from packet captures')],
      certifications: ['cert-security-plus'],
    },
  },
  { id: 'support', group: 'infrastructure', title: t('Suporte Técnico / Help Desk', 'Technical Support / Help Desk'), skills: { 'networks-http': 35, 'network-security': 25, 'security-foundations': 25 } },
  // ── Other ──
  { id: 'student', group: 'other', title: t('Estudante ou recém-formado em TI', 'IT student or recent graduate'), skills: { 'networks-http': 25, 'transactions-acid': 20, 'processors-concurrency': 20, 'security-foundations': 10 } },
  { id: 'non-tech', group: 'other', title: t('Área fora de tecnologia', 'Outside technology'), skills: {} },
];

export const careerRole = (id: string): CareerRole | undefined => careerRoles.find((role) => role.id === id);
export const targetRoles = careerRoles.filter((role) => role.target);

const LEVEL_FACTOR: Record<Seniority, number> = { junior: 0.7, mid: 1, senior: 1.2 };
/** What someone of this role and seniority is assumed to know before showing any evidence. */
export const assumedSkill = (role: CareerRole, level: Seniority, skill: string): number => Math.min(90, Math.round((role.skills[skill] ?? 0) * LEVEL_FACTOR[level]));
