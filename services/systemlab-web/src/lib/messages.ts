import type { Locale } from '@shared/i18n/locale';
import { useI18n } from '../i18n';

/** Text kept next to the feature that uses it, one catalog per locale. */
export function useMessages<T>(catalog: Record<Locale, T>): T {
  return catalog[useI18n().locale];
}
