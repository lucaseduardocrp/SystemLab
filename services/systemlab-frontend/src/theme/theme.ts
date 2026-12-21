import { useSyncExternalStore } from 'react';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'systemlab.theme';
export const themePreferences: readonly ThemePreference[] = ['system', 'light', 'dark'];

const isPreference = (value: unknown): value is ThemePreference => value === 'system' || value === 'light' || value === 'dark';
const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

function storedPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isPreference(stored)) return stored;
  } catch {
    // Storage can be unavailable (private mode); follow the system.
  }
  return 'system';
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'system') return darkQuery().matches ? 'dark' : 'light';
  return preference;
}

/** Computed value of a design token (e.g. `--bg`) as a computed colour string, for libraries that cannot read CSS variables. */
export function readToken(name: string): string {
  const probe = document.createElement('span');
  probe.style.color = `var(${name})`;
  probe.style.display = 'none';
  document.body.appendChild(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

interface DesktopBridge { setTheme?: (preference: ThemePreference, background: string) => void }

let preference = storedPreference();
let resolved = resolveTheme(preference);
const listeners = new Set<() => void>();

function apply() {
  resolved = resolveTheme(preference);
  document.documentElement.dataset.theme = resolved;
  const background = readToken('--bg');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', background);
  (window as unknown as { systemlabDesktop?: DesktopBridge }).systemlabDesktop?.setTheme?.(preference, background);
  listeners.forEach((listener) => listener());
}

export function setThemePreference(next: ThemePreference) {
  preference = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // The choice still applies for this session.
  }
  apply();
}

/** Call once before the first render; keeps `system` in step with the OS. */
export function initTheme() {
  apply();
  darkQuery().addEventListener('change', () => { if (preference === 'system') apply(); });
}

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

export function useTheme() {
  const currentPreference = useSyncExternalStore(subscribe, () => preference);
  const currentResolved = useSyncExternalStore(subscribe, () => resolved);
  return { preference: currentPreference, resolved: currentResolved, setPreference: setThemePreference };
}
