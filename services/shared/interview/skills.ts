// The skills that practice is measured against, grouped by area. Interview reports, project rounds and
// solved algorithm problems each score some of them.

import type { Locale } from '../i18n/locale';

type Text = Record<Locale, string>;

export interface SkillArea {
  id: string;
  label: Text;
  skills: { id: string; label: Text }[];
}

const skill = (id: string, en: string, pt: string) => ({ id, label: { en, 'pt-BR': pt } });
const area = (id: string, en: string, pt: string, skills: SkillArea['skills']): SkillArea => ({ id, label: { en, 'pt-BR': pt }, skills });

export const skillAreas: SkillArea[] = [
  area('requirements', 'Requirements', 'Requisitos', [
    skill('scoping', 'Scoping', 'Escopo'),
    skill('estimation', 'Estimation', 'Estimativas'),
    skill('non-functionals', 'Non-functionals', 'Não funcionais'),
    skill('api-design', 'API design', 'Design de API'),
  ]),
  area('architecture', 'Architecture', 'Arquitetura', [
    skill('components', 'Components', 'Componentes'),
    skill('data-model', 'Data model', 'Modelo de dados'),
    skill('storage-choice', 'Storage choice', 'Escolha de storage'),
    skill('queues', 'Queues', 'Filas'),
  ]),
  area('scaling', 'Scaling', 'Escala', [
    skill('caching', 'Caching', 'Cache'),
    skill('sharding', 'Sharding', 'Sharding'),
    skill('hot-keys', 'Hot keys', 'Chaves quentes'),
    skill('replication', 'Replication', 'Replicação'),
  ]),
  area('tradeoffs', 'Trade-offs', 'Trade-offs', [
    skill('consistency', 'Consistency', 'Consistência'),
    skill('cost', 'Cost', 'Custo'),
    skill('explaining', 'Explaining', 'Explicação'),
    skill('alternatives', 'Alternatives', 'Alternativas'),
  ]),
  area('coding', 'Coding', 'Código', [
    skill('correctness', 'Correctness', 'Correção'),
    skill('verification', 'Verification', 'Verificação'),
    skill('code-quality', 'Code quality', 'Qualidade'),
    skill('ai-driving', 'Driving the AI', 'Condução da IA'),
  ]),
  area('algorithms', 'Algorithms', 'Algoritmos', [
    skill('arrays-hashing', 'Arrays & hashing', 'Arrays e hashing'),
    skill('strings-stacks', 'Strings & stacks', 'Strings e pilhas'),
    skill('search-sorting', 'Search & sorting', 'Busca e ordenação'),
    skill('dp-graphs', 'DP & graphs', 'PD e grafos'),
  ]),
  // One per study track, with the id of its module.
  area('fundamentals', 'Study tracks', 'Trilhas', [
    skill('networks-http', 'Networks & HTTP', 'Redes e HTTP'),
    skill('processors-concurrency', 'Concurrency', 'Concorrência'),
    skill('transactions-acid', 'Transactions', 'Transações'),
    skill('scalability-lb', 'Scalability', 'Escalabilidade'),
    skill('system-architecture', 'Architecture', 'Arquitetura'),
    skill('distributed-transactions', 'Sagas', 'Sagas'),
    skill('monolith-migration', 'Migration', 'Migração'),
  ]),
  // Cybersecurity: one per security module, with the id of its module.
  area('security', 'Cybersecurity', 'Cibersegurança', [
    skill('security-foundations', 'Security basics', 'Fundamentos de segurança'),
    skill('crypto-authentication', 'Crypto & auth', 'Cripto e autenticação'),
    skill('web-app-security', 'Web security', 'Segurança web'),
    skill('pentest-methodology', 'Pentesting', 'Pentest'),
    skill('network-security', 'Network security', 'Segurança de redes'),
    skill('devsecops-pipeline', 'DevSecOps', 'DevSecOps'),
    skill('blue-team-forensics', 'Blue team', 'Blue team e forense'),
    skill('offensive-security', 'Offensive security', 'Segurança ofensiva'),
    skill('secure-engineering', 'Secure engineering', 'Engenharia segura'),
    skill('ci-cd-testing', 'CI/CD & testing', 'CI/CD e testes'),
    skill('iac-cloud-security', 'IaC & cloud', 'IaC e nuvem'),
    skill('container-k8s-security', 'Containers & K8s', 'Contêineres e K8s'),
    skill('devsecops-architecture', 'DevSecOps architecture', 'Arquitetura DevSecOps'),
    skill('cert-security-plus', 'Security+ prep', 'Prep. Security+'),
    skill('cert-pentest', 'Pentest certs', 'Certs de pentest'),
    skill('cert-cloud-security', 'Cloud security certs', 'Certs de nuvem'),
    skill('cert-cissp', 'CISSP/CISM prep', 'Prep. CISSP/CISM'),
    skill('cert-devsecops', 'DevSecOps certs', 'Certs DevSecOps'),
  ]),
];

/** The areas a system design interview can give evidence about. */
export const designSkillIds = skillAreas.slice(0, 4).flatMap((item) => item.skills.map((entry) => entry.id));
