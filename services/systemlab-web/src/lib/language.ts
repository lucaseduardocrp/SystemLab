import { isCodeLanguage, type CodeLanguage } from '@shared/code/languages';

const KEY = 'systemlab.language';

/** The language last chosen anywhere in the app; new exercises start in it. */
export function preferredLanguage(fallback: CodeLanguage = 'javascript'): CodeLanguage {
  try {
    const stored = window.localStorage.getItem(KEY);
    if (isCodeLanguage(stored)) return stored;
  } catch {
    // Storage can be unavailable; use the default.
  }
  return fallback;
}

export function rememberLanguage(language: CodeLanguage) {
  try {
    window.localStorage.setItem(KEY, language);
  } catch {
    // The choice still applies to this page.
  }
}
