import { describe, expect, it } from 'vitest';
import { createSaver } from './saver';

function harness() {
  const state = { revision: 0, fail: false, stored: [] as number[] };
  const saver = createSaver({
    revision: () => state.revision,
    persist: async () => {
      if (state.fail) throw new Error('offline');
      state.stored.push(state.revision);
    },
    onStart: () => undefined, onSaved: () => undefined, onError: () => undefined, onSettled: () => undefined,
  });
  return { state, saver };
}

describe('saver', () => {
  it('flushes a pending edit and does nothing when there is none', async () => {
    const { state, saver } = harness();
    expect(await saver.flush()).toBe(true);
    state.revision = 1;
    expect(await saver.flush()).toBe(true);
    expect(await saver.flush()).toBe(true);
    expect(state.stored).toEqual([1]);
  });

  it('reports a failed save and recovers on the next attempt', async () => {
    const { state, saver } = harness();
    state.revision = 1;
    state.fail = true;
    expect(await saver.flush()).toBe(false);
    state.fail = false;
    expect(await saver.flush()).toBe(true);
  });
});
