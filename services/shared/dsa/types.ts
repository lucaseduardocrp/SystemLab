import type { Localized } from '../i18n/locale';

export interface VizArray {
  name: string;
  values: (string | number)[];
  /** Pointer name → index. */
  pointers?: Record<string, number>;
  highlight?: number[];
  /** Cells that are out of play. */
  dim?: number[];
}

/** One frame of the step-by-step visualisation. Only the parts a problem needs are filled. */
export interface VizStep {
  note: Localized;
  arrays?: VizArray[];
  grid?: { values: string[][]; highlight?: [number, number][] };
  map?: { name: string; entries: [string, string][] };
  stack?: { name: string; items: string[] };
  /** Set on the last step. */
  result?: string;
}

export interface DsaCase { args: unknown[]; expected: unknown }

export type DsaDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface DsaProblem {
  id: string;
  title: Localized;
  difficulty: DsaDifficulty;
  topics: string[];
  summary: Localized;
  statement: Localized;
  constraints: string[];
  functionName: string;
  params: { name: string; type: string }[];
  returns: string;
  /** The first cases are shown as examples; the rest only run on submit. */
  cases: DsaCase[];
  /** Any order of the answer is accepted. */
  unordered?: boolean;
  hints: Localized[];
  /** Markdown: intuition, approach, complexity and pitfalls. */
  writeup: Localized;
  solution: string;
  inputs: { label: Localized; args: unknown[] }[];
  /** Replays the reference algorithm over `args`, which must have the shape of a case. */
  trace(args: unknown[]): VizStep[];
}

export const VISIBLE_CASES = 3;
