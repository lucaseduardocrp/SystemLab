import { AsyncLocalStorage } from 'node:async_hooks';

export interface AuthUser {
  id: string;
  githubId: string;
  login: string;
  name: string | null;
  avatarUrl: string | null;
}

export interface RequestStore { user?: AuthUser }

/** Who is making the current request. The record store reads it, so no service has to pass a user around. */
export const requestContext = new AsyncLocalStorage<RequestStore>();

export const currentUser = (): AuthUser | undefined => requestContext.getStore()?.user;
