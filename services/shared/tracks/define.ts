import { localized as l, type Localized } from '../i18n/locale';
import type { Challenge, Lesson } from './types';

/** A text in both languages, Portuguese first. */
export const t = l;

interface QuestionSource { prompt: Localized; right: Localized; wrong: Localized[]; why: Localized }

export const ask = (prompt: Localized, right: Localized, wrong: Localized[], why: Localized): QuestionSource => ({ prompt, right, wrong, why });

export const lesson = (id: string, title: Localized, body: Localized, questions: QuestionSource[]): Lesson => ({
  id, title, body,
  quiz: questions.map(({ prompt, right, wrong, why }, index) => ({ id: `${id}-${index + 1}`, prompt, options: [right, ...wrong], explanation: why })),
});

/** `params` is written as in TypeScript: "a: number, b: string[]". */
export const challenge = (source: Omit<Challenge, 'params'> & { params: string }): Challenge => ({
  ...source,
  params: source.params.split(', ').map((entry) => {
    const [name, type] = entry.split(': ');
    return { name, type };
  }),
});
