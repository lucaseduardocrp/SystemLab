import { httpClient } from './httpClient';
import type { ApiClient } from './types';

/** The renderer always talks to the API that the desktop app starts on this computer. */
export const api: ApiClient = httpClient;
export type { ApiClient } from './types';
