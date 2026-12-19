import { parcelSearch } from './parcel-search';
import { rateLimiter } from './rate-limiter';
import { roomBooking } from './room-booking';
import { labsPipelineScenarios } from './track-labs-pipeline';
import { labsInfraScenarios } from './track-labs-infra';
import { pipelineGate } from './track-devsecops';
import { authGuard, inputGuard, logHunter } from './track-security';
import { bankLedger, orderSaga, stranglerFacade } from './track-data';
import { httpRouter, jobPool, loadBalancer } from './track-web';
import { isTestFile, projectPhases, type CodingPhase, type ProjectPhase, type ProjectScenario } from './types';

export * from './grading';
export * from './types';

export const projectScenarios: ProjectScenario[] = [parcelSearch, rateLimiter, roomBooking, httpRouter, jobPool, bankLedger, loadBalancer, orderSaga, stranglerFacade, inputGuard, authGuard, logHunter, pipelineGate, ...labsInfraScenarios, ...labsPipelineScenarios];
export const projectScenario = (id: string): ProjectScenario | undefined => projectScenarios.find((scenario) => scenario.id === id);

/** The files that arrive on entering a phase. */
export const filesAddedAt = (scenario: ProjectScenario, phase: ProjectPhase): Record<string, string> => scenario.added[phase as CodingPhase] ?? {};

export const visibleTests = (files: Record<string, string>): string[] => Object.keys(files).filter(isTestFile).sort();

export const nextPhase = (phase: ProjectPhase): ProjectPhase | null => projectPhases[projectPhases.indexOf(phase) + 1] ?? null;
