// Hub items → the runtime types of tracks, labs, projects, algorithm problems and the pack of the Hub.
import { localized, type Localized } from '../i18n/locale';
import type { DsaProblem } from '../dsa/types';
import type { LabDefinition } from '../lab/types';
import type { ProjectScenario } from '../projects/types';
import type { TrackModule } from '../tracks/types';
import type { PackBundle } from '../types/entities';
import { HUB_PACK_ID, HUB_PREFIX, hubDataSchemas, type ArticleData, type DesignData, type DsaData, type HubItem, type InterviewContextData, type LabData, type ProjectData, type TrackData } from './schemas';

const same = (value: string): Localized => localized(value, value);
const files = (list: { path: string; content: string }[]): Record<string, string> => Object.fromEntries(list.map((file) => [file.path, file.content]));
export const hubRuntimeId = (slug: string) => `${HUB_PREFIX}${slug}`;

export function trackFromData(data: TrackData): TrackModule {
  const id = hubRuntimeId(data.id);
  return {
    id, area: data.area, level: data.level, title: same(data.title), summary: same(data.summary),
    certifications: data.certifications.length ? data.certifications : undefined,
    lessons: data.lessons.map((lesson) => ({
      id: `${id}-${lesson.id}`, title: same(lesson.title), body: same(lesson.body),
      quiz: lesson.quiz.map((question, index) => ({
        id: `${id}-${lesson.id}-${index + 1}`, prompt: same(question.prompt),
        options: [question.correct, ...question.wrong].map(same), explanation: same(question.explanation),
      })),
    })),
    challenges: data.challenges.map((item) => ({
      id: item.id, title: same(item.title), prompt: same(item.prompt), functionName: item.functionName, params: item.params,
      returns: item.returns, cases: item.cases.map((entry) => ({ args: entry.args, expected: entry.expected })), solution: item.solution, async: item.async,
    })),
    projects: data.projects, designProblems: data.designProblems,
  };
}

export function labFromData(data: LabData): LabDefinition {
  return {
    slug: hubRuntimeId(data.slug), version: 1, category: data.category, difficulty: data.difficulty, minutes: data.minutes, driver: data.driver,
    title: same(data.title), summary: same(data.summary), objectives: data.objectives.map(same), prerequisites: data.prerequisites.map(same),
    skills: data.skills, networks: data.networks,
    nodes: data.nodes.map((node) => ({ ...node, role: same(node.role) })),
    missions: data.missions.map((mission) => ({
      id: mission.id, title: same(mission.title), instructions: same(mission.instructions), hints: mission.hints.map(same),
      checks: mission.checks.map((check) => ({ ...check, title: same(check.title), failure: same(check.failure) })) as LabDefinition['missions'][number]['checks'],
      solution: mission.solution,
    })),
  };
}

export function projectFromData(data: ProjectData): ProjectScenario {
  return {
    id: hubRuntimeId(data.id), title: same(data.title), company: data.company, summary: same(data.summary), difficulty: data.difficulty,
    minutes: { ...data.minutes }, tickets: { fix: same(data.tickets.fix), extend: same(data.tickets.extend), twist: same(data.tickets.twist) },
    files: files(data.files),
    added: { extend: files(data.addedExtend), twist: files(data.addedTwist) },
    hiddenTests: files(data.hiddenTests), reference: files(data.reference),
    questions: {
      orientation: same(data.questions.orientation), fix: same(data.questions.fix), extend: same(data.questions.extend),
      twist: same(data.questions.twist), debrief: same(data.questions.debrief),
    },
  };
}

export function dsaFromData(data: DsaData): DsaProblem {
  const inputs = data.cases.slice(0, 3).map((entry, index) => ({ label: same(`#${index + 1}`), args: entry.args }));
  return {
    id: hubRuntimeId(data.id), title: same(data.title), difficulty: data.difficulty, topics: data.topics, summary: same(data.summary),
    statement: same(data.statement), constraints: data.constraints, functionName: data.functionName, params: data.params, returns: data.returns,
    cases: data.cases.map((entry) => ({ args: entry.args, expected: entry.expected })), unordered: data.unordered,
    hints: data.hints.map(same), writeup: same(data.writeup), solution: data.solution, inputs,
    // Custom problems carry no step-by-step animation: one frame shows the input.
    trace: (args) => [{ note: same(JSON.stringify(args)), result: JSON.stringify(args) }],
  };
}

/** The text appended to the problem of a mock interview, so the interviewer plays the role. */
export function interviewBrief(data: InterviewContextData): string {
  const lines = [
    `Interview context (${data.title}):`,
    `Role: ${data.role}${data.company ? ` at ${data.company}` : ''} · level: ${data.seniority}`,
    data.summary,
    `Focus areas: ${data.focusAreas.join('; ')}`,
  ];
  if (data.likelyQuestions.length) lines.push(`Questions to cover: ${data.likelyQuestions.join(' | ')}`);
  if (data.evaluationCriteria.length) lines.push(`Evaluate the candidate on: ${data.evaluationCriteria.join('; ')}`);
  if (data.interviewerNotes) lines.push(`Interviewer notes: ${data.interviewerNotes}`);
  lines.push(`Job description:\n${data.jobDescription.slice(0, 4000)}`);
  return lines.join('\n');
}

/** The personal pack: custom design problems and articles ride on the existing pack mechanism. */
export function personalPack(items: HubItem[]): PackBundle | null {
  const problems = items.filter((item) => item.kind === 'design').map((item) => hubDataSchemas.design.safeParse(item.data)).flatMap((result) => (result.success ? [result.data] : []));
  const articles = items.filter((item) => item.kind === 'article').map((item) => hubDataSchemas.article.safeParse(item.data)).flatMap((result) => (result.success ? [result.data] : []));
  if (!problems.length && !articles.length) return null;
  return {
    format: 'systemlab-pack@1',
    manifest: { id: HUB_PACK_ID, name: 'My Hub', version: '1.0.0', description: 'Problems and articles registered in My Hub.', author: 'Me', license: 'Private', tags: ['personal'] },
    problems: problems as DesignData[], articles: articles as ArticleData[],
  } as PackBundle;
}

/** Id a custom design problem gets once the personal pack is installed. */
export const designRuntimeId = (slug: string) => `${HUB_PACK_ID}.${slug}`;
