import { useCallback, useEffect, useRef, useState } from 'react';
import type { PracticeRecord, RecordCollection } from '../api/records';

const SAVE_DELAY_MS = 600;

export interface RecordState<T> {
  /** Undefined until loaded. */
  record: T | undefined;
  error: string | null;
  update: (patch: Partial<T> | ((current: T) => Partial<T>)) => void;
  /** Writes what is pending now. */
  flush: () => Promise<void>;
}

/** One stored document, edited locally and saved shortly after each change. */
export function useRecord<T extends PracticeRecord>(collection: RecordCollection<T>, id: string, initial: () => T): RecordState<T> {
  const [record, setRecord] = useState<T>();
  const [error, setError] = useState<string | null>(null);
  const current = useRef<T>(undefined);
  const dirty = useRef(false);
  const timer = useRef<number>(undefined);
  const writing = useRef<Promise<unknown>>(Promise.resolve());

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (dirty.current && current.current) {
      dirty.current = false;
      const value = current.current;
      // Writes go one after another so an older one never lands on top of a newer one.
      writing.current = writing.current.then(() => collection.put(value)).then(
        () => setError(null),
        (reason: unknown) => { dirty.current = true; setError(reason instanceof Error ? reason.message : String(reason)); },
      );
    }
    await writing.current;
  }, [collection]);

  useEffect(() => {
    let alive = true;
    collection.get(id).then((stored) => {
      if (!alive) return;
      current.current = stored ?? initial();
      setRecord(current.current);
    }, (reason: unknown) => { if (alive) setError(reason instanceof Error ? reason.message : String(reason)); });
    return () => { alive = false; void flush(); };
    // `initial` only seeds a missing record.
  }, [collection, id, flush]);

  const update = useCallback((patch: Partial<T> | ((value: T) => Partial<T>)) => {
    if (!current.current) return;
    current.current = { ...current.current, ...(typeof patch === 'function' ? patch(current.current) : patch) };
    dirty.current = true;
    setRecord(current.current);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
  }, [flush]);

  return { record, error, update, flush };
}
