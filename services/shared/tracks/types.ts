import type { Localized } from '../i18n/locale';

export type TrackLevel = 'junior' | 'mid' | 'senior';
export const trackLevels: TrackLevel[] = ['junior', 'mid', 'senior'];

export interface Question {
  id: string;
  prompt: Localized;
  /** In the order they are written: the first one is right. Screens shuffle them. */
  options: Localized[];
  explanation: Localized;
}

export interface Lesson {
  id: string;
  title: Localized;
  /** Markdown. */
  body: Localized;
  quiz: Question[];
}

export interface Challenge {
  id: string;
  title: Localized;
  /** Markdown. */
  prompt: Localized;
  functionName: string;
  params: { name: string; type: string }[];
  returns: string;
  /** The first cases are examples; the rest only run on submit. */
  cases: { args: unknown[]; expected: unknown }[];
  solution: string;
  /** The solution returns a promise. */
  async?: boolean;
}

/** The subject a module belongs to. Modules without one are `systems`. */
export type TrackArea = 'systems' | 'security';
export const trackAreas: TrackArea[] = ['systems', 'security'];

export interface TrackModule {
  id: string;
  area?: TrackArea;
  /** Exams the module prepares for. Set on certification-prep modules. */
  certifications?: string[];
  level: TrackLevel;
  title: Localized;
  summary: Localized;
  lessons: Lesson[];
  challenges: Challenge[];
  /** Project scenarios and canvas problems that put the module to work. */
  projects: string[];
  designProblems: string[];
}
