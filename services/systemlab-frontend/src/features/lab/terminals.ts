// One xterm per machine, kept outside React so switching tabs or pages keeps the screen.
import { FitAddon } from '@xterm/addon-fit';
import { Terminal, type ITheme } from '@xterm/xterm';
import '@xterm/xterm/css/xterm.css';
import type { LabRuntime } from '@shared/lab/runtime';
import { readToken } from '../../theme/theme';

interface Entry { term: Terminal; fit: FitAddon; element: HTMLDivElement; off: () => void; size: string; timer?: ReturnType<typeof setTimeout> }

const entries = new Map<string, Entry>();

function theme(): ITheme {
  return { background: readToken('--bg'), foreground: readToken('--text'), cursor: readToken('--accent'), selectionBackground: readToken('--selection') };
}

const cssValue = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function create(runtime: LabRuntime, environmentId: string, node: string): Entry {
  const term = new Terminal({ fontFamily: cssValue('--font-mono'), fontSize: parseInt(cssValue('--font-size-md'), 10), cursorBlink: true, scrollback: 5000, theme: theme() });
  const fit = new FitAddon();
  term.loadAddon(fit);
  const element = document.createElement('div');
  element.className = 'lab-terminal';
  element.dataset.node = node;
  const session = runtime.attachTerminal(environmentId, node);
  term.onData((data) => session.write(data));
  const off = session.onData((data) => term.write(data));
  return { term, fit, element, off, size: '' };
}

/** Shows the machine's terminal inside `container`, creating it the first time. Returns how to hide it. */
export function mountTerminal(runtime: LabRuntime, environmentId: string, node: string, container: HTMLElement): () => void {
  let entry = entries.get(node);
  if (!entry) {
    entry = create(runtime, environmentId, node);
    entries.set(node, entry);
  }
  const current = entry;
  container.appendChild(current.element);
  if (!current.term.element) current.term.open(current.element);
  current.term.options.theme = theme();

  const resize = () => {
    if (!current.element.clientWidth) return;
    current.fit.fit();
    const size = `cols ${current.term.cols} rows ${current.term.rows}`;
    if (size === current.size) return;
    current.size = size;
    clearTimeout(current.timer);
    // A serial line carries no window size: tell the guest through the platform's own channel.
    current.timer = setTimeout(() => { void runtime.exec(environmentId, node, `stty -F /dev/ttyS0 ${size}`).catch(() => undefined); }, 400);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(current.element);
  resize();
  current.term.focus();
  return () => {
    observer.disconnect();
    current.element.remove();
  };
}

/** The last lines of a machine's screen, for the tutor. Empty when its terminal was never opened. */
export function readTerminal(node: string, lines = 60): string {
  const buffer = entries.get(node)?.term.buffer.active;
  if (!buffer) return '';
  const text: string[] = [];
  for (let at = Math.max(0, buffer.length - lines); at < buffer.length; at++) text.push(buffer.getLine(at)?.translateToString(true) ?? '');
  return text.join('\n').trim();
}

export function retintTerminals() {
  for (const { term } of entries.values()) term.options.theme = theme();
}

/** Marks in every screen that the machines jumped to a snapshot. */
export function noteInTerminals(snapshot: string) {
  for (const { term } of entries.values()) term.write(`\r\n\x1b[2m--- snapshot: ${snapshot} ---\x1b[0m\r\n`);
}

export function disposeTerminals() {
  for (const entry of entries.values()) {
    clearTimeout(entry.timer);
    entry.off();
    entry.term.dispose();
    entry.element.remove();
  }
  entries.clear();
}
