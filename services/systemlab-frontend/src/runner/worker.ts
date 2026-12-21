import { execute, type RunRequest } from './sandbox';

// The code being run may come from an AI suggestion: it gets no network, storage or further workers.
for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches', 'Worker', 'BroadcastChannel']) {
  try {
    Object.defineProperty(globalThis, name, { value: undefined, configurable: false, writable: false });
  } catch {
    // Not defined in this browser.
  }
}

const post = globalThis.postMessage.bind(globalThis) as (value: unknown) => void;
globalThis.addEventListener('message', (event: MessageEvent<RunRequest>) => {
  void execute(event.data).then((response) => {
    try {
      post(response);
    } catch {
      // A solution returned something that cannot be copied out (a function, for instance).
      post(JSON.parse(JSON.stringify(response)));
    }
  });
});
