interface SaverOptions {
  /** Revision of the design currently on screen. */
  revision: () => number;
  persist: () => Promise<unknown>;
  onStart: () => void;
  onSaved: (revision: number) => void;
  onError: (error: unknown) => void;
  onSettled: () => void;
}

/** Saves are chained so an older snapshot can never overwrite a newer one on the server. */
export function createSaver(options: SaverOptions) {
  let chain: Promise<void> = Promise.resolve();
  let saved = options.revision();

  function save(): Promise<void> {
    chain = chain.then(async () => {
      const target = options.revision();
      options.onStart();
      try {
        await options.persist();
        saved = Math.max(saved, target);
        options.onSaved(saved);
      } catch (error) {
        options.onError(error);
      } finally {
        options.onSettled();
      }
    });
    return chain;
  }

  /** Persists anything pending and reports whether the design on screen is now stored. */
  async function flush(): Promise<boolean> {
    await chain;
    if (options.revision() !== saved) await save();
    return options.revision() === saved;
  }

  return { save, flush };
}
