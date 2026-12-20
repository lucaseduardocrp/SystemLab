import { starterFor, type CodeLanguage } from '../code/languages';
import { arrayProblems } from './arrays';
import { structureProblems } from './structures';
import type { DsaProblem } from './types';

export * from './types';

const order = { Easy: 0, Medium: 1, Hard: 2 };
export const dsaProblems: DsaProblem[] = [...arrayProblems, ...structureProblems].sort((a, b) => order[a.difficulty] - order[b.difficulty]);
export const dsaProblem = (id: string): DsaProblem | undefined => dsaProblems.find((problem) => problem.id === id);

export type DsaLanguage = CodeLanguage;

export const starterCode = (problem: DsaProblem, language: DsaLanguage): string => starterFor(problem, language);
