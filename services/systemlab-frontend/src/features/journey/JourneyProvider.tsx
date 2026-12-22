import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import type { Celebration, JourneyState } from '@shared/journey/types';
import { loadHistory, type History } from '../categories/progress';
import { journeyApi } from './api';
import { Celebrations } from './Celebrations';
import { completedNodes } from './nodes';

const HEARTBEAT_MS = 30_000;
const SYNC_MS = 120_000;
/** Time counts only while the person is doing something: a click, a key or a scroll in the last minute. */
const IDLE_MS = 60_000;
/** Screens that are not studying. */
const NOT_STUDY = /^\/(journey|settings|hub)?\/?(setup)?$/;

interface JourneyContextValue {
  state: JourneyState | undefined;
  /** What the learner has done, as read for the trail; undefined until loaded. */
  history: History | undefined;
  celebrations: Celebration[];
  error: string | null;
  /** Reads progress again and pays what was finished. */
  refresh: () => Promise<void>;
  saveProfile: (input: { goals?: string[]; dailyGoalMinutes?: number }) => Promise<void>;
  dismiss: (index: number) => void;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

export function useJourney(): JourneyContextValue {
  const value = useContext(JourneyContext);
  if (!value) throw new Error('useJourney must be used inside JourneyProvider');
  return value;
}

const studying = (pathname: string): boolean => pathname !== '/' && !NOT_STUDY.test(pathname);

export function JourneyProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const [state, setState] = useState<JourneyState>();
  const [history, setHistory] = useState<History>();
  const [celebrations, setCelebrations] = useState<Celebration[]>([]);
  const [error, setError] = useState<string | null>(null);
  const lastActivity = useRef(Date.now());
  const paid = useRef(new Set<string>());
  const timeZone = useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', []);

  const apply = useCallback((update: { state: JourneyState; celebrations: Celebration[] }) => {
    setState(update.state);
    paid.current = new Set(update.state.completed);
    if (update.celebrations.length) setCelebrations((current) => [...current, ...update.celebrations]);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const read = await loadHistory();
      setHistory(read);
      const finished = completedNodes(read).filter((node) => !paid.current.has(node.id));
      if (finished.length) apply(await journeyApi.sync(finished));
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }, [apply]);

  // First read of the journey, then pay whatever was already finished.
  useEffect(() => {
    let alive = true;
    journeyApi.state().then((read) => {
      if (!alive) return;
      setState(read);
      paid.current = new Set(read.completed);
      void refresh();
    }, (reason: unknown) => { if (alive) setError(reason instanceof Error ? reason.message : String(reason)); });
    return () => { alive = false; };
  }, [refresh]);

  // Study time: a beat every 30 s while the window is visible, the person is active and the screen is a study one.
  useEffect(() => {
    const touch = () => { lastActivity.current = Date.now(); };
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'pointermove'] as const;
    for (const name of events) window.addEventListener(name, touch, { passive: true });
    return () => { for (const name of events) window.removeEventListener(name, touch); };
  }, []);
  const route = useRef(pathname);
  route.current = pathname;
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || !studying(route.current) || Date.now() - lastActivity.current > IDLE_MS) return;
      journeyApi.heartbeat(timeZone).then(apply, () => undefined);
    }, HEARTBEAT_MS);
    return () => window.clearInterval(timer);
  }, [apply, timeZone]);

  // Content finished while studying is paid when the learner leaves it, when the window returns, and now and then.
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current !== pathname) void refresh();
    previous.current = pathname;
  }, [pathname, refresh]);
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void refresh(); }, SYNC_MS);
    const onVisible = () => { if (document.visibilityState === 'visible') void refresh(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [refresh]);

  const saveProfile = useCallback(async (input: { goals?: string[]; dailyGoalMinutes?: number }) => {
    apply(await journeyApi.updateProfile({ ...input, timeZone }));
  }, [apply, timeZone]);

  const dismiss = useCallback((index: number) => setCelebrations((current) => current.filter((_, position) => position !== index)), []);
  const value = useMemo(() => ({ state, history, celebrations, error, refresh, saveProfile, dismiss }), [state, history, celebrations, error, refresh, saveProfile, dismiss]);
  return (
    <JourneyContext.Provider value={value}>
      {children}
      <Celebrations />
    </JourneyContext.Provider>
  );
}
