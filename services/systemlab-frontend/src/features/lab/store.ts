// The one live lab of the window. The machines belong to this module, not to a page, so navigating never leaks them.
import { useSyncExternalStore } from 'react';
import type { Frame } from '@shared/lab/runtime';
import { runChecks, score } from '@shared/lab/engine';
import { instantiate } from '@shared/lab/variation';
import type { CheckResult, LabAttempt, LabCheck, LabDefinition } from '@shared/lab/types';
import type { ChatMessage } from '../../api/ai';
import { ApiError } from '../../api/httpClient';
import { labApi } from './api';
import { createWasmRuntime, loadBrowserAssets } from './runtime';
import { withQemu } from './runtime/qemuRuntime';
import { disposeTerminals, noteInTerminals } from './terminals';

export const runtime = withQemu(createWasmRuntime(loadBrowserAssets));
export const SANDBOX_SLUG = 'sandbox';
const FRAME_LIMIT = 2000;
const FRAME_REFRESH_MS = 500;

export type BootPhase = 'boot' | 'setup' | 'ready';
export type Busy = 'validate' | 'reset' | 'finish' | 'destroy' | null;

export interface LabSession {
  lab: LabDefinition;
  phase: 'creating' | 'running' | 'failed';
  recordId: string | null;
  environmentId: string | null;
  progress: Record<string, BootPhase>;
  results: Record<string, CheckResult>;
  completed: string[];
  /** Hints shown and solutions revealed, per mission. Survives resets: the help was taken. */
  hints: Record<string, number>;
  revealed: Record<string, boolean>;
  tutor: ChatMessage[];
  startedAt: string;
  busy: Busy;
  /** Why creating or the last operation failed. */
  error: string | null;
  /** Set when the API refused because another record is still live. */
  conflictId: string | null;
}

let session: LabSession | null = null;
let frames: Frame[] = [];
let pending: Frame[] = [];
let unsubscribeFrames: (() => void) | null = null;
let frameTimer: ReturnType<typeof setTimeout> | null = null;
/** The boot in flight: it cannot be interrupted, so the next one waits for it. */
let booting: Promise<unknown> = Promise.resolve();

const listeners = new Set<() => void>();
const frameListeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
const subscribeFrames = (listener: () => void) => { frameListeners.add(listener); return () => { frameListeners.delete(listener); }; };

// Machines live in memory: whatever the API still lists as live comes from a window that is gone.
const reconciled: Promise<unknown> = labApi.reconcile().catch(() => undefined);

export const useLabSession = () => useSyncExternalStore(subscribe, () => session);
export const useFrames = () => useSyncExternalStore(subscribeFrames, () => frames);

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Applies a change only while the session started at `target` is still the live one. */
function patch(target: string, change: Partial<LabSession> | ((current: LabSession) => Partial<LabSession>)) {
  if (!session || session.startedAt !== target) return;
  session = { ...session, ...(typeof change === 'function' ? change(session) : change) };
  emit();
}

function publishFrames() {
  frameTimer = null;
  frames = [...frames, ...pending].slice(-FRAME_LIMIT);
  pending = [];
  frameListeners.forEach((listener) => listener());
}

export function clearFrames() {
  frames = [];
  pending = [];
  frameListeners.forEach((listener) => listener());
}

function watchFrames(environmentId: string) {
  unsubscribeFrames = runtime.onFrame(environmentId, (frame) => {
    pending.push(frame);
    if (pending.length > FRAME_LIMIT) pending.shift();
    frameTimer ??= setTimeout(publishFrames, FRAME_REFRESH_MS);
  });
}

const audit = (environmentId: string | null, action: string, detail?: Record<string, unknown>) => {
  void labApi.addAudit({ environmentId, action, detail }).catch(() => undefined);
};

export const labRamMb = (lab: LabDefinition) => lab.nodes.reduce((total, node) => total + node.ramMb, 0);

export async function startLab(lab: LabDefinition): Promise<void> {
  if (session && session.phase !== 'failed') return;
  const startedAt = new Date().toISOString();
  // Each attempt gets its own variant of the lab.
  const instance = instantiate(lab, startedAt);
  session = { lab: instance, phase: 'creating', recordId: null, environmentId: null, progress: {}, results: {}, completed: [], hints: {}, revealed: {}, tutor: [], startedAt, busy: null, error: null, conflictId: null };
  clearFrames();
  emit();
  const run = booting.then(async () => {
    await reconciled;
    if (session?.startedAt !== startedAt) return;
    let recordId: string | null = null;
    try {
      recordId = (await labApi.createEnvironment({ labSlug: lab.slug, labVersion: lab.version, driver: lab.driver, ramMb: labRamMb(lab) })).id;
      patch(startedAt, { recordId });
      const environmentId = await runtime.create({ driver: lab.driver, networks: lab.networks, nodes: instance.nodes }, ({ node, phase }) => {
        patch(startedAt, (current) => ({ progress: { ...current.progress, [node]: phase } }));
      });
      // Cancelled while booting: the machines go as soon as they exist.
      if (session?.startedAt !== startedAt) {
        await runtime.destroy(environmentId);
        await labApi.destroyEnvironment(recordId);
        return;
      }
      watchFrames(environmentId);
      patch(startedAt, { phase: 'running', environmentId });
      await labApi.updateEnvironment(recordId, { state: 'running' });
    } catch (error) {
      const conflict = error instanceof ApiError && error.status === 409 && typeof error.details?.environmentId === 'string' ? error.details.environmentId : null;
      patch(startedAt, { phase: 'failed', error: message(error), conflictId: conflict });
      if (recordId) {
        audit(recordId, 'environment.boot-failed', { message: message(error).slice(0, 500) });
        await labApi.destroyEnvironment(recordId).catch(() => undefined);
      }
    }
  });
  booting = run.catch(() => undefined);
  await run;
}

export function showHint(missionId: string) {
  if (session) patch(session.startedAt, (current) => ({ hints: { ...current.hints, [missionId]: (current.hints[missionId] ?? 0) + 1 } }));
}

export function revealSolution(missionId: string) {
  if (session) patch(session.startedAt, (current) => ({ revealed: { ...current.revealed, [missionId]: true } }));
}

export function setTutorHistory(tutor: ChatMessage[]) {
  if (session) patch(session.startedAt, { tutor });
}

export async function destroyLab(): Promise<void> {
  const current = session;
  if (!current) return;
  patch(current.startedAt, { busy: 'destroy' });
  unsubscribeFrames?.();
  unsubscribeFrames = null;
  if (frameTimer) clearTimeout(frameTimer);
  frameTimer = null;
  disposeTerminals();
  if (current.environmentId) await runtime.destroy(current.environmentId).catch(() => undefined);
  if (current.recordId) await labApi.destroyEnvironment(current.recordId).catch(() => undefined);
  if (session?.startedAt === current.startedAt) {
    session = null;
    clearFrames();
    emit();
  }
}

/** Closes the stale record the API reported and tries again. */
export async function replaceConflicting(): Promise<void> {
  const current = session;
  if (!current?.conflictId) return;
  await labApi.destroyEnvironment(current.conflictId).catch(() => undefined);
  session = null;
  await startLab(current.lab);
}

type Running = LabSession & { environmentId: string; recordId: string };

/** Runs one long operation at a time on the running environment. */
async function operate<T>(busy: Exclude<Busy, null>, task: (current: Running) => Promise<T>): Promise<T | null> {
  const current = session;
  if (!current?.environmentId || current.busy) return null;
  patch(current.startedAt, { busy, error: null });
  try {
    return await task(current as Running);
  } catch (error) {
    patch(current.startedAt, { error: message(error) });
    return null;
  } finally {
    patch(current.startedAt, { busy: null });
  }
}

/** Keeps the latest result of each check and marks the missions that now pass entirely. */
async function check(current: Running, checks: LabCheck[]): Promise<CheckResult[]> {
  const results = await runChecks(runtime, current.environmentId, current.lab, checks);
  const merged = { ...session?.results, ...Object.fromEntries(results.map((result) => [result.checkId, result])) };
  const completed = current.lab.missions.filter((mission) => mission.checks.every((item) => merged[item.id]?.passed)).map((mission) => mission.id);
  const fresh = completed.filter((id) => !current.completed.includes(id));
  // The point "back to last mission" returns to.
  for (const id of fresh) await runtime.snapshot(current.environmentId, `mission-${id}`);
  patch(current.startedAt, { results: merged, completed });
  void labApi.updateEnvironment(current.recordId, { completedMissions: completed }).catch(() => undefined);
  return Object.values(merged);
}

export function validateMission(missionId: string) {
  return operate('validate', async (current) => {
    const mission = current.lab.missions.find((item) => item.id === missionId);
    if (mission) await check(current, mission.checks);
  });
}

/** Back to the start, or to the state right after the last completed mission. */
export function restoreLab(to: 'baseline' | 'mission') {
  return operate('reset', async (current) => {
    const last = current.completed.at(-1);
    const name = to === 'mission' && last ? `mission-${last}` : 'baseline';
    await labApi.updateEnvironment(current.recordId, { state: 'resetting' }).catch(() => undefined);
    try {
      await runtime.restore(current.environmentId, name);
      if (name === 'baseline') patch(current.startedAt, { results: {}, completed: [] });
      noteInTerminals(name);
      clearFrames();
      audit(current.recordId, 'environment.restored', { snapshot: name });
    } finally {
      await labApi.updateEnvironment(current.recordId, { state: 'running', ...(name === 'baseline' ? { completedMissions: [] } : {}) }).catch(() => undefined);
    }
  });
}

/** Checks everything once more against the machines as they are now and records the attempt. */
export function finishLab(report: string): Promise<LabAttempt | null> {
  return operate('finish', async (current) => {
    const results = await check(current, current.lab.missions.flatMap((mission) => mission.checks));
    return labApi.saveAttempt({
      environmentId: current.recordId, labSlug: current.lab.slug, score: score(results, current.lab),
      results, report, startedAt: current.startedAt, finishedAt: new Date().toISOString(),
      hintsUsed: Object.values(session?.hints ?? {}).reduce((sum, count) => sum + count, 0),
      solutionsRevealed: Object.keys(session?.revealed ?? {}).length,
    });
  });
}

// Closing the window ends the machines: ask first.
window.addEventListener('beforeunload', (event) => {
  if (session && session.phase !== 'failed') event.preventDefault();
});
