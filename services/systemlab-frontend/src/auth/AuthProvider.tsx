import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { authApi, type AuthSession, type AuthUser } from '../api/auth';
import { UNAUTHORIZED_EVENT } from '../api/httpClient';
import { PageLoading } from '../components/ui';
import { useMessages } from '../lib/messages';
import { LoginPage } from './LoginPage';
import { messages } from './messages';

interface AuthContextValue {
  user: AuthUser;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}

/** Shows the sign-in screen until someone is signed in; everything inside can rely on `useAuth()`. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const m = useMessages(messages);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setSession(await authApi.session());
      setError(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }, []);

  useEffect(() => {
    void refresh();
    // Any 401 from the API means the session ended (another tab signed out, or it expired).
    const ended = () => setSession((current) => (current ? { ...current, user: null } : current));
    window.addEventListener(UNAUTHORIZED_EVENT, ended);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, ended);
  }, [refresh]);

  const user = session?.user ?? null;
  const value = useMemo<AuthContextValue | null>(() => user && {
    user,
    signOut: async () => { await authApi.logout(); await refresh(); },
    deleteAccount: async () => { await authApi.deleteAccount(); await refresh(); },
  }, [user, refresh]);

  if (error && !session) return <div className="container page"><p className="banner banner-warning">{error}</p></div>;
  if (!session) return <div className="login-page"><PageLoading /><p className="muted small">{m.checking}</p></div>;
  if (!value) return <LoginPage session={session} onSignedIn={refresh} />;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
