import { architecture } from './architecture';
import { securityModules } from './security';
import { concurrency } from './concurrency';
import { distributed } from './distributed';
import { migration } from './migration';
import { networks } from './networks';
import { scaling } from './scaling';
import { transactions } from './transactions';
import type { Challenge, TrackArea, TrackModule } from './types';

export * from './types';

/** In study order, junior first. */
export const trackModules: TrackModule[] = [networks, concurrency, transactions, scaling, architecture, distributed, migration, ...securityModules];

export const trackModule = (id: string): TrackModule | undefined => trackModules.find((item) => item.id === id);
export const trackChallenge = (module: TrackModule, id: string): Challenge | undefined => module.challenges.find((item) => item.id === id);
/** Every question of the module: what its test asks. */
export const moduleQuestions = (module: TrackModule) => module.lessons.flatMap((item) => item.quiz);
/** The score from which the test of a module counts as passed. */
export const PASS_SCORE = 70;
/** Where a module is studied: the subject it belongs to. */
export const trackAreaOf = (module: TrackModule): TrackArea => module.area ?? 'systems';
