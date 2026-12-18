import { parcelSearch } from './parcel-search';
import { rateLimiter } from './rate-limiter';
import { roomBooking } from './room-booking';
import { isTestFile, projectPhases, type CodingPhase, type ProjectPhase, type ProjectScenario } from './types';

export * from './grading';
export * from './types';

export const projectScenarios: ProjectScenario[] = [parcelSearch, rateLimiter, roomBooking];
export const projectScenario = (id: string): ProjectScenario | undefined => projectScenarios.find((scenario) => scenario.id === id);

/** The files that arrive on entering a phase. */
export const filesAddedAt = (scenario: ProjectScenario, phase: ProjectPhase): Record<string, string> => scenario.added[phase as CodingPhase] ?? {};

export const visibleTests = (files: Record<string, string>): string[] => Object.keys(files).filter(isTestFile).sort();

export const nextPhase = (phase: ProjectPhase): ProjectPhase | null => projectPhases[projectPhases.indexOf(phase) + 1] ?? null;
