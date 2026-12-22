// The quality bar of a Hub item. Mirrors what the catalog tests demand of built-in content, so a
// custom item is as good as the ones that ship. Pure: code that has to run is checked in the browser.
import { formatZodIssues } from '../schemas/content';
import { skillAreas } from '../interview/skills';
import { hubDataSchemas, type DsaData, type HubKind, type LabData, type ProjectData, type TrackData } from './schemas';

export interface QualityIssue { level: 'error' | 'warning'; path: string; message: string }
export interface QualityContext { projectIds: string[]; designIds: string[] }

const error = (path: string, message: string): QualityIssue => ({ level: 'error', path, message });
const warn = (path: string, message: string): QualityIssue => ({ level: 'warning', path, message });
const duplicates = (values: string[]) => values.filter((value, index) => values.indexOf(value) !== index);
export const skillIds = skillAreas.flatMap((area) => area.skills.map((skill) => skill.id));
export const isTestFile = (path: string) => path.endsWith('.test.ts');

function checkTrack(data: TrackData, context: QualityContext): QualityIssue[] {
  const issues: QualityIssue[] = [];
  for (const id of duplicates(data.lessons.map((lesson) => lesson.id))) issues.push(error('lessons', `duplicate lesson id "${id}"`));
  for (const id of duplicates(data.challenges.map((item) => item.id))) issues.push(error('challenges', `duplicate challenge id "${id}"`));
  data.lessons.forEach((lesson, index) => {
    if (lesson.body.length < 500) issues.push(warn(`lessons.${index}.body`, 'a lesson should teach: aim for at least a few paragraphs with an example'));
    if (!/^#{2,3} /m.test(lesson.body)) issues.push(warn(`lessons.${index}.body`, 'structure the lesson with ## headings'));
    lesson.quiz.forEach((question, at) => {
      const options = [question.correct, ...question.wrong].map((option) => option.trim().toLowerCase());
      if (new Set(options).size !== options.length) issues.push(error(`lessons.${index}.quiz.${at}`, 'the four options must be different'));
      if (question.explanation.length < 40) issues.push(warn(`lessons.${index}.quiz.${at}.explanation`, 'explain why the right option is right'));
    });
  });
  data.challenges.forEach((item, index) => {
    if (!item.solution.includes(item.functionName)) issues.push(error(`challenges.${index}.solution`, `the solution must define ${item.functionName}`));
    if (item.cases.some((entry) => entry.expected === undefined)) issues.push(error(`challenges.${index}.cases`, 'every case needs an "expected" value'));
    if (item.prompt.length < 150) issues.push(warn(`challenges.${index}.prompt`, 'describe the task, the input and the output, with an example'));
  });
  if (!data.projects.length && !data.designProblems.length) issues.push(warn('projects', 'link a project or a design problem so the module is put to work'));
  for (const id of data.projects.filter((id) => !context.projectIds.includes(id))) issues.push(error('projects', `unknown project "${id}"`));
  for (const id of data.designProblems.filter((id) => !context.designIds.includes(id))) issues.push(error('designProblems', `unknown design problem "${id}"`));
  return issues;
}

function checkLab(data: LabData): QualityIssue[] {
  const issues: QualityIssue[] = [];
  const nodes = data.nodes.map((node) => node.name);
  const networks = data.networks.map((network) => network.id);
  for (const name of duplicates(nodes)) issues.push(error('nodes', `duplicate node "${name}"`));
  for (const id of duplicates(networks)) issues.push(error('networks', `duplicate network "${id}"`));
  const limit = data.driver === 'wasm' ? 1024 : 6144;
  data.nodes.forEach((node, index) => {
    if (node.ramMb > limit) issues.push(error(`nodes.${index}.ramMb`, `${data.driver} labs allow at most ${limit} MB per machine`));
    for (const face of node.interfaces) if (!networks.includes(face.network)) issues.push(error(`nodes.${index}.interfaces`, `unknown network "${face.network}"`));
  });
  for (const skill of data.skills.filter((id) => !skillIds.includes(id))) issues.push(error('skills', `unknown skill "${skill}" (see the skill graph)`));
  if (!data.skills.length) issues.push(warn('skills', 'link at least one skill so the lab feeds the skill graph'));
  for (const id of duplicates(data.missions.map((mission) => mission.id))) issues.push(error('missions', `duplicate mission "${id}"`));
  const checkIds = data.missions.flatMap((mission) => mission.checks.map((check) => check.id));
  for (const id of duplicates(checkIds)) issues.push(error('missions', `duplicate check id "${id}"`));
  data.missions.forEach((mission, index) => {
    const at = `missions.${index}`;
    if (mission.instructions.length < 120) issues.push(warn(`${at}.instructions`, 'say what to do and what "done" looks like'));
    for (const step of mission.solution) if (!nodes.includes(step.node)) issues.push(error(`${at}.solution`, `unknown node "${step.node}"`));
    for (const check of mission.checks) {
      if ('node' in check && !nodes.includes(check.node)) issues.push(error(`${at}.checks.${check.id}`, `unknown node "${check.node}"`));
      if (check.kind === 'traffic') {
        if (!networks.includes(check.network)) issues.push(error(`${at}.checks.${check.id}`, `unknown network "${check.network}"`));
        if (check.stimulus && !nodes.includes(check.stimulus.node)) issues.push(error(`${at}.checks.${check.id}`, `unknown node "${check.stimulus.node}"`));
      }
      for (const pattern of [check.kind === 'exec' ? check.outputMatches : undefined, check.kind === 'exec' ? check.outputExcludes : undefined]) {
        if (!pattern) continue;
        try { new RegExp(pattern, 'm'); } catch { issues.push(error(`${at}.checks.${check.id}`, `invalid regular expression "${pattern}"`)); }
      }
    }
    if (mission.checks.length < 2) issues.push(warn(`${at}.checks`, 'two or more checks give partial credit'));
  });
  if (data.objectives.length < 2) issues.push(warn('objectives', 'list what the student will be able to do afterwards'));
  return issues;
}

function checkProject(data: ProjectData): QualityIssue[] {
  const issues: QualityIssue[] = [];
  const paths = data.files.map((file) => file.path);
  for (const path of duplicates(paths)) issues.push(error('files', `duplicate file "${path}"`));
  if (!paths.some(isTestFile)) issues.push(error('files', 'the repository needs a visible test file (*.test.ts)'));
  if (!data.hiddenTests.every((file) => isTestFile(file.path))) issues.push(error('hiddenTests', 'hidden tests must end in .test.ts'));
  if (!data.reference.some((file) => !isTestFile(file.path))) issues.push(error('reference', 'the reference solution needs source files'));
  for (const key of ['fix', 'extend', 'twist'] as const) if (data.tickets[key].length < 120) issues.push(warn(`tickets.${key}`, 'a ticket states the problem, the expected behaviour and how to verify it'));
  if (!data.addedExtend.length && !data.addedTwist.length) issues.push(warn('addedExtend', 'later phases usually bring new tests with them'));
  return issues;
}

function checkDsa(data: DsaData): QualityIssue[] {
  const issues: QualityIssue[] = [];
  if (!data.solution.includes(data.functionName)) issues.push(error('solution', `the solution must define ${data.functionName}`));
  if (data.cases.some((entry) => entry.expected === undefined)) issues.push(error('cases', 'every case needs an "expected" value'));
  if (!data.hints.length) issues.push(warn('hints', 'add graded hints, from a nudge to the key idea'));
  if (!/complex|O\(/i.test(data.writeup)) issues.push(warn('writeup', 'the write-up should state time and space complexity'));
  if (!data.constraints.length) issues.push(warn('constraints', 'state input limits'));
  if (new Set(data.cases.map((entry) => JSON.stringify(entry.args))).size < data.cases.length) issues.push(warn('cases', 'some cases repeat the same input'));
  return issues;
}

/** Schema and structure checks, with no code executed. An item with an error cannot be saved. */
export function assessHubData(kind: HubKind, data: unknown, context: QualityContext = { projectIds: [], designIds: [] }): QualityIssue[] {
  const parsed = hubDataSchemas[kind].safeParse(data);
  if (!parsed.success) return formatZodIssues(parsed.error).map((message) => error(message.split(': ')[0], message.split(': ').slice(1).join(': ')));
  const value = parsed.data as never;
  switch (kind) {
    case 'track': return checkTrack(value, context);
    case 'lab': return checkLab(value);
    case 'project': return checkProject(value);
    case 'dsa': return checkDsa(value);
    case 'design': {
      const problem = value as { statement: string; hints: string[]; keyPoints: { weight: number }[] };
      return [
        ...(problem.statement.length < 400 ? [warn('statement', 'a statement sets the scene, the users and the goal: aim for 400+ characters')] : []),
        ...(problem.hints.length < 2 ? [warn('hints', 'add at least two hints')] : []),
        ...(problem.keyPoints.length < 5 ? [warn('keyPoints', 'five or more key points make the judges more precise')] : []),
        ...(problem.keyPoints.every((entry) => entry.weight === problem.keyPoints[0].weight) ? [warn('keyPoints', 'weight the key points: what matters most gets 4–5')] : []),
      ];
    }
    case 'article': {
      const article = value as { body: string };
      return [
        ...(article.body.length < 1500 ? [warn('body', 'an article should go deep: aim for 1500+ characters')] : []),
        ...(((article.body.match(/^## /gm) ?? []).length < 2) ? [warn('body', 'use at least two ## sections')] : []),
      ];
    }
    case 'interview': {
      const context_ = value as { jobDescription: string; likelyQuestions: string[]; evaluationCriteria: string[] };
      return [
        ...(context_.jobDescription.length < 300 ? [warn('jobDescription', 'paste the whole job description: the interviewer draws from it')] : []),
        ...(context_.likelyQuestions.length < 3 ? [warn('likelyQuestions', 'list a few questions to cover')] : []),
        ...(context_.evaluationCriteria.length < 3 ? [warn('evaluationCriteria', 'say how the candidate will be judged')] : []),
      ];
    }
  }
}

export const hasErrors = (issues: QualityIssue[]) => issues.some((issue) => issue.level === 'error');
