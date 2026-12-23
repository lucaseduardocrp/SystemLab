// The rules of review, exams, diagnostic, next steps and portfolio. Pure functions: nothing here reads a clock
// or a store.
import type { Locale } from '@shared/i18n/locale';
import type { SkillState } from '@shared/interview/compute';
import { skillAreas } from '@shared/interview/skills';
import { getLab, labs } from '@shared/lab';
import type { LabAttempt } from '@shared/lab/types';
import { PASS_SCORE, trackAreaOf, trackLevels, trackModule, trackModules, type Question, type TrackArea } from '@shared/tracks';
import { shuffled } from '../tracks/progress';

// ── Spaced review ─────────────────────────────────────────────────────────

/** Days until a question comes back: after a miss, then after each right answer. Past the last one it leaves. */
export const REVIEW_INTERVALS = [1, 3, 7, 16, 35];
export const REVIEW_SESSION = 10;
const DAY_MS = 86_400_000;

export interface ReviewItem { box: number; due: string; misses: number }
export type ReviewQueue = Record<string, ReviewItem>;
export interface Answer { questionId: string; correct: boolean }

export function applyAnswers(queue: ReviewQueue, answers: Answer[], now: Date): ReviewQueue {
  const next = { ...queue };
  const after = (days: number) => new Date(now.getTime() + days * DAY_MS).toISOString();
  for (const { questionId, correct } of answers) {
    const item = next[questionId];
    if (!correct) next[questionId] = { box: 0, due: after(REVIEW_INTERVALS[0]), misses: (item?.misses ?? 0) + 1 };
    // A right answer only counts when the question was due: repeating it minutes later proves nothing.
    else if (item && item.due <= now.toISOString()) {
      const box = item.box + 1;
      if (box >= REVIEW_INTERVALS.length) delete next[questionId];
      else next[questionId] = { ...item, box, due: after(REVIEW_INTERVALS[box]) };
    }
  }
  return next;
}

export const allQuestions = (): Map<string, Question> => new Map(trackModules.flatMap((module) => module.lessons.flatMap((lesson) => lesson.quiz)).map((question) => [question.id, question]));

/** Questions of the queue that still exist, the longest overdue first. */
export function dueQuestions(queue: ReviewQueue, now: Date): Question[] {
  const known = allQuestions();
  return Object.entries(queue).filter(([id, item]) => known.has(id) && item.due <= now.toISOString())
    .sort(([, a], [, b]) => a.due.localeCompare(b.due)).map(([id]) => known.get(id)!);
}

// ── Mock exams ────────────────────────────────────────────────────────────

export const EXAM_QUESTIONS = 40;
export const SECONDS_PER_QUESTION = 75;

/** Modules mixed into an exam besides the prep module itself. */
const RELATED: Record<string, string[]> = {
  'cert-security-plus': ['security-foundations', 'crypto-authentication', 'network-security', 'blue-team-forensics'],
  'cert-pentest': ['pentest-methodology', 'offensive-security', 'web-app-security', 'network-security'],
  'cert-cloud-security': ['iac-cloud-security', 'container-k8s-security'],
  'cert-devsecops': ['devsecops-pipeline', 'ci-cd-testing', 'iac-cloud-security', 'container-k8s-security'],
  'cert-cissp': ['security-foundations', 'crypto-authentication', 'secure-engineering', 'devsecops-architecture'],
};

export const examModules = () => trackModules.filter((module) => module.certifications?.length);

export interface ExamQuestion { question: Question; domain: string }

/** Half from the prep module (its lessons are the domains), half from related modules (one domain each). */
export function buildExam(moduleId: string, seed: string): ExamQuestion[] {
  const prep = trackModule(moduleId);
  if (!prep) return [];
  const own = prep.lessons.flatMap((lesson) => lesson.quiz.map((question) => ({ question, domain: lesson.id })));
  const related = (RELATED[moduleId] ?? []).flatMap((id) => (trackModule(id)?.lessons ?? []).flatMap((lesson) => lesson.quiz.map((question) => ({ question, domain: id }))));
  const pick = <T>(items: T[], count: number, salt: string) => shuffled(items, `${seed}:${salt}`).slice(0, count);
  const half = Math.ceil(EXAM_QUESTIONS / 2);
  const first = pick(own, related.length ? half : EXAM_QUESTIONS, 'own');
  return pick([...first, ...pick(related, EXAM_QUESTIONS - first.length, 'related')], EXAM_QUESTIONS, 'order');
}

export function domainTitle(moduleId: string, domain: string, locale: Locale): string {
  return trackModule(domain)?.title[locale] ?? trackModule(moduleId)?.lessons.find((lesson) => lesson.id === domain)?.title[locale] ?? domain;
}

export interface DomainScore { domain: string; right: number; total: number }
/** `answers` holds the chosen option of each question; 0 is the right one. Unanswered counts as wrong. */
export function gradeExam(exam: ExamQuestion[], answers: Record<string, number>): { score: number; domains: DomainScore[] } {
  const domains = new Map<string, DomainScore>();
  for (const { question, domain } of exam) {
    const entry = domains.get(domain) ?? { domain, right: 0, total: 0 };
    entry.total += 1;
    if (answers[question.id] === 0) entry.right += 1;
    domains.set(domain, entry);
  }
  const right = [...domains.values()].reduce((sum, item) => sum + item.right, 0);
  return { score: exam.length ? Math.round((right / exam.length) * 100) : 0, domains: [...domains.values()].sort((a, b) => a.right / a.total - b.right / b.total) };
}

// ── Placement diagnostic ──────────────────────────────────────────────────

const PER_MODULE = 2;

export interface DiagnosticQuestion { question: Question; moduleId: string }

/** Two questions of every module of the area, junior first. Certification prep is not measured. */
export function buildDiagnostic(area: TrackArea, seed: string): DiagnosticQuestion[] {
  return trackModules.filter((module) => trackAreaOf(module) === area && !module.certifications)
    .sort((a, b) => trackLevels.indexOf(a.level) - trackLevels.indexOf(b.level))
    .flatMap((module) => shuffled(module.lessons.flatMap((lesson) => lesson.quiz), `${seed}:${module.id}`).slice(0, PER_MODULE)
      .map((question) => ({ question, moduleId: module.id })));
}

export function gradeDiagnostic(questions: DiagnosticQuestion[], answers: Record<string, number>): Record<string, number> {
  const tally = new Map<string, { right: number; total: number }>();
  for (const { question, moduleId } of questions) {
    const entry = tally.get(moduleId) ?? { right: 0, total: 0 };
    entry.total += 1;
    if (answers[question.id] === 0) entry.right += 1;
    tally.set(moduleId, entry);
  }
  return Object.fromEntries([...tally].map(([id, item]) => [id, Math.round((item.right / item.total) * 100)]));
}

// ── Next steps ────────────────────────────────────────────────────────────

export interface NextStep { skillId: string; score: number; kind: 'track' | 'lab'; id: string; route: string; title: string }

/** For the weakest skills with evidence: a lab that exercises it and was not passed yet, else its module. */
export function nextSteps(states: Record<string, SkillState>, attempts: LabAttempt[], locale: Locale, count = 3): NextStep[] {
  const passed = new Set(attempts.filter((attempt) => attempt.score >= PASS_SCORE).map((attempt) => attempt.labSlug));
  const weak = skillAreas.flatMap((area) => area.skills)
    .filter(({ id }) => states[id]?.status === 'slipping' || states[id]?.status === 'developing')
    .sort((a, b) => Number(states[b.id].status === 'slipping') - Number(states[a.id].status === 'slipping') || states[a.id].score! - states[b.id].score!);
  const used = new Set<string>();
  const steps: NextStep[] = [];
  for (const { id } of weak) {
    const lab = labs.find((item) => item.skills.includes(id) && !passed.has(item.slug) && !used.has(item.slug));
    const module = trackModule(id);
    if (lab) {
      used.add(lab.slug);
      steps.push({ skillId: id, score: states[id].score!, kind: 'lab', id: lab.slug, route: `/labs/${lab.slug}`, title: lab.title[locale] });
    } else if (module) steps.push({ skillId: id, score: states[id].score!, kind: 'track', id, route: `/tracks/${id}`, title: module.title[locale] });
    if (steps.length >= count) break;
  }
  return steps;
}

// ── Portfolio ─────────────────────────────────────────────────────────────

export interface PortfolioData {
  attempts: LabAttempt[];
  states: Record<string, SkillState>;
  exams: { moduleId: string; score: number; at: string }[];
  campaignReports: { title: string; report: string; at: string }[];
  projects?: { title: string; level: string; summary: string; at: string }[];
}

const COPY = {
  'pt-BR': {
    title: 'Portfólio de estudos', note: 'Gerado pelo SystemLab a partir dos meus registros locais. É um registro de prática, não uma certificação: as verificações rodam no meu computador.',
    labs: 'Laboratórios concluídos', help: (hints: number, solutions: number) => `dicas: ${hints}, soluções reveladas: ${solutions}`,
    report: 'Relatório', skills: 'Habilidades', exams: 'Simulados (melhor resultado)', campaigns: 'Campanhas', projects: 'Projetos reais defendidos em entrevista', level: 'Nível estimado pela IA', none: 'Nada ainda.',
  },
  en: {
    title: 'Study portfolio', note: 'Generated by SystemLab from my local records. It is a record of practice, not a certification: the checks run on my own computer.',
    labs: 'Completed labs', help: (hints: number, solutions: number) => `hints: ${hints}, solutions revealed: ${solutions}`,
    report: 'Report', skills: 'Skills', exams: 'Mock exams (best result)', campaigns: 'Campaigns', projects: 'Real projects defended in an interview', level: 'Level estimated by the AI', none: 'Nothing yet.',
  },
};

/** The best passed attempt of each lab. */
export function bestAttempts(attempts: LabAttempt[]): LabAttempt[] {
  const best = new Map<string, LabAttempt>();
  for (const attempt of attempts) {
    if (attempt.score >= PASS_SCORE && attempt.score > (best.get(attempt.labSlug)?.score ?? -1)) best.set(attempt.labSlug, attempt);
  }
  return [...best.values()].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
}

const quote = (text: string) => text.split('\n').map((line) => `> ${line}`).join('\n');

export function portfolioMarkdown(data: PortfolioData, locale: Locale, name: string): string {
  const copy = COPY[locale];
  const day = (at: string) => at.slice(0, 10);
  const labLines = bestAttempts(data.attempts).map((attempt) => [
    `### ${getLab(attempt.labSlug)?.title[locale] ?? attempt.labSlug}: ${attempt.score}/100`,
    `${day(attempt.finishedAt)} · ${copy.help(attempt.hintsUsed ?? 0, attempt.solutionsRevealed ?? 0)}`,
    ...(attempt.report ? [`**${copy.report}**`, quote(attempt.report)] : []),
  ].join('\n\n'));
  const skills = skillAreas.flatMap((area) => area.skills).filter(({ id }) => data.states[id]?.score != null)
    .sort((a, b) => data.states[b.id].score! - data.states[a.id].score!)
    .map(({ id, label }) => `- ${label[locale]}: ${data.states[id].score}/100`);
  const bestExams = new Map<string, number>();
  for (const exam of data.exams) bestExams.set(exam.moduleId, Math.max(exam.score, bestExams.get(exam.moduleId) ?? 0));
  const exams = [...bestExams].map(([id, score]) => `- ${trackModule(id)?.title[locale] ?? id}: ${score}%`);
  const reports = data.campaignReports.map((item) => `### ${item.title}\n\n${day(item.at)}\n\n${quote(item.report)}`);
  const projects = (data.projects ?? []).map((item) => `### ${item.title}\n\n${day(item.at)} · ${copy.level}: ${item.level}\n\n${quote(item.summary)}`);
  const section = (title: string, items: string[], separator: string) => `## ${title}\n\n${items.length ? items.join(separator) : copy.none}`;
  return `${[
    `# ${copy.title}${name ? `: ${name}` : ''}`, copy.note,
    section(copy.projects, projects, '\n\n'), section(copy.labs, labLines, '\n\n'), section(copy.campaigns, reports, '\n\n'),
    section(copy.exams, exams, '\n'), section(copy.skills, skills, '\n'),
  ].join('\n\n')}\n`;
}
