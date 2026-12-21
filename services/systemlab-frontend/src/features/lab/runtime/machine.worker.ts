// Runs one emulator away from the UI thread.
import { createDirectMachine, type Machine } from './machine';
import type { FromWorker, ToWorker } from './workerProtocol';

const scope = self as unknown as { postMessage(message: FromWorker, transfer?: Transferable[]): void; onmessage: ((event: MessageEvent<ToWorker>) => void) | null };
let machine: Machine | null = null;

scope.onmessage = ({ data }) => {
  if (data.type === 'boot') {
    try {
      machine = createDirectMachine(data.config);
      machine.onSerial((port, bytes) => scope.postMessage({ type: 'serial', port, data: bytes }));
      machine.onFrame((frame) => scope.postMessage({ type: 'frame', frame }));
    } catch (error) {
      scope.postMessage({ type: 'crash', error: String(error) });
    }
  } else if (data.type === 'write') machine?.write(data.port, data.data);
  else if (data.type === 'receive') machine?.receive(data.frame);
  else {
    const call = !machine ? Promise.reject(new Error('The machine is not running.')) : data.method === 'restore' ? machine.restore(data.state) : machine[data.method]();
    call.then(
      (value) => scope.postMessage({ type: 'reply', id: data.id, value: value ?? undefined }, value ? [value] : []),
      (error) => scope.postMessage({ type: 'reply', id: data.id, error: String(error) }),
    );
  }
};
