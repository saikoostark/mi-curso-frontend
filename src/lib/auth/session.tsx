'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  api,
  getAccessToken,
  isAccessTokenFresh,
  onSessionExpired,
  refreshSession,
  setAccessToken,
} from '../api';
import type { UserView } from '../types';

type SessionStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface SessionContextValue {
  user: UserView | null;
  status: SessionStatus;
  login: (identifier: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserView | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');
  const startedRef = useRef(false);

  useEffect(() => {
    // StrictMode double-invokes effects in dev; the refresh endpoint rotates
    // the token, so a second call would be treated as reuse and revoke sessions.
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      const stored = getAccessToken();
      try {
        // A stored token that has not expired yet is reused as-is, so a reload
        // with a healthy session costs one /auth/me call and no token rotation.
        // If the server has revoked it anyway, /auth/me 401s and `request()`
        // refreshes once before failing.
        if (isAccessTokenFresh(stored)) {
          const current = await api.me();
          setUser(current);
          setStatus('authenticated');
          return;
        }

        // No token, an expired token, or an opaque one: the httpOnly refresh
        // cookie is the only remaining way to prove the session.
        const session = await refreshSession();
        setUser(session.user);
        setStatus('authenticated');
      } catch {
        setAccessToken(null);
        setUser(null);
        setStatus('unauthenticated');
      }
    })();
  }, []);

  // A refresh rejected by the server ends the session for this page lifetime:
  // drop the user so protected layouts send the visitor to the login page
  // instead of leaving them on a shell where every action 401s.
  useEffect(() => {
    return onSessionExpired(() => {
      setUser(null);
      setStatus('unauthenticated');
    });
  }, []);

  const login = useCallback(async (identifier: string, password: string) => {
    const session = await api.login(identifier, password);
    setAccessToken(session.accessToken);
    setUser(session.user);
    setStatus('authenticated');
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logoutCurrent();
    } catch {
      // Ignore: the local session must be cleared regardless of server state.
    } finally {
      setAccessToken(null);
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const updated = await api.me();
      setUser(updated);
    } catch {
      // Keep the current user on failure; the next authed call will refresh.
    }
  }, []);

  const value = useMemo(
    () => ({ user, status, login, logout, refreshUser }),
    [user, status, login, logout, refreshUser],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
