import { arrayProblems } from './arrays';
import { structureProblems } from './structures';
import type { DsaProblem } from './types';

export * from './types';

const order = { Easy: 0, Medium: 1, Hard: 2 };
export const dsaProblems: DsaProblem[] = [...arrayProblems, ...structureProblems].sort((a, b) => order[a.difficulty] - order[b.difficulty]);
export const dsaProblem = (id: string): DsaProblem | undefined => dsaProblems.find((problem) => problem.id === id);

export type DsaLanguage = 'javascript' | 'typescript';

export function starterCode(problem: DsaProblem, language: DsaLanguage): string {
  const params = problem.params.map((param) => (language === 'typescript' ? `${param.name}: ${param.type}` : param.name)).join(', ');
  const returns = language === 'typescript' ? `: ${problem.returns}` : '';
  return `function ${problem.functionName}(${params})${returns} {\n  \n}\n`;
}
