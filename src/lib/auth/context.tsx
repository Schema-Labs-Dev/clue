'use client';

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  getIdentityToken,
  type User as PrivyUser,
  useCreateWallet,
  useIdentityToken,
  usePrivy,
  useUser,
} from '@privy-io/react-auth';
import {getAuthMe, logoutFromBackend, syncAuthSession} from './api';
import {
  getPrivyEmbeddedEthereumWallet,
  getPrivySyncFingerprint,
  parseAuthError,
} from './helpers';
import type {AppUser, AuthStatus} from './types';

interface AppAuthContextValue {
  ready: boolean;
  authenticated: boolean;
  status: AuthStatus;
  user: AppUser | null;
  privyUser: PrivyUser | null;
  error: string | null;
  ensureSession: (options?: {force?: boolean}) => Promise<AppUser | null>;
  logout: () => Promise<void>;
  clearError: () => void;
}

const defaultContextValue: AppAuthContextValue = {
  ready: false,
  authenticated: false,
  status: 'loading',
  user: null,
  privyUser: null,
  error: null,
  ensureSession: async () => null,
  logout: async () => {},
  clearError: () => {},
};

const AppAuthContext = createContext<AppAuthContextValue>(defaultContextValue);

export function AppAuthProvider({children}: {children: React.ReactNode}) {
  const {authenticated, getAccessToken, logout: privyLogout, ready} = usePrivy();
  const {createWallet} = useCreateWallet();
  const {identityToken} = useIdentityToken();
  const {refreshUser, user: privyUser} = useUser();

  const [error, setError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<
    'idle' | 'syncing' | 'authenticated' | 'error'
  >('idle');
  const [user, setUser] = useState<AppUser | null>(null);

  const syncPromiseRef = useRef<Promise<AppUser | null> | null>(null);
  const syncFingerprintRef = useRef<string | null>(null);

  useEffect(() => {
    if (!ready || authenticated) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setUser(null);
      setError(null);
      setSyncState('idle');
      syncFingerprintRef.current = null;
      syncPromiseRef.current = null;
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [authenticated, ready]);

  async function ensureSession(options?: {force?: boolean}) {
    if (!ready || !authenticated || !privyUser) {
      return null;
    }

    const force = options?.force ?? false;
    const currentFingerprint = getPrivySyncFingerprint(privyUser);

    if (syncPromiseRef.current) {
      return syncPromiseRef.current;
    }

    if (
      user &&
      syncFingerprintRef.current === currentFingerprint &&
      !force
    ) {
      setSyncState('authenticated');
      return user;
    }

    setSyncState('syncing');
    setError(null);

    const syncPromise = (async () => {
      let latestPrivyUser = privyUser;
      let embeddedWallet = getPrivyEmbeddedEthereumWallet(latestPrivyUser);

      if (!embeddedWallet) {
        latestPrivyUser = (await refreshUser()) ?? latestPrivyUser;
        embeddedWallet = getPrivyEmbeddedEthereumWallet(latestPrivyUser);
      }

      if (!embeddedWallet) {
        await createWallet();
        latestPrivyUser = (await refreshUser()) ?? latestPrivyUser;
      }

      const accessToken = await getAccessToken();
      const currentIdentityToken = identityToken ?? (await getIdentityToken());

      if (!accessToken) {
        throw new Error('Privy did not return an access token.');
      }

      if (!currentIdentityToken) {
        throw new Error(
          'Privy identity token is missing. Enable identity tokens in the Privy dashboard.'
        );
      }

      await syncAuthSession(accessToken, currentIdentityToken);
      const localUser = (await getAuthMe(accessToken)).user;

      setUser(localUser);
      setSyncState('authenticated');
      syncFingerprintRef.current = getPrivySyncFingerprint(latestPrivyUser);

      return localUser;
    })()
      .catch((syncError: unknown) => {
        setSyncState('error');
        setError(parseAuthError(syncError));
        throw syncError;
      })
      .finally(() => {
        syncPromiseRef.current = null;
      });

    syncPromiseRef.current = syncPromise;
    return syncPromise;
  }

  async function logout() {
    try {
      const accessToken = await getAccessToken();

      if (accessToken) {
        await logoutFromBackend(accessToken);
      }
    } catch {
      // We still want to clear the Privy session locally even if the backend
      // logout request fails.
    }

    await privyLogout();
    setUser(null);
    setError(null);
    setSyncState('idle');
    syncFingerprintRef.current = null;
    syncPromiseRef.current = null;
  }

  function clearError() {
    setError(null);
  }

  const status = useMemo<AuthStatus>(() => {
    if (!ready) {
      return 'loading';
    }

    if (!authenticated) {
      return 'anonymous';
    }

    if (syncState === 'syncing') {
      return 'syncing';
    }

    if (syncState === 'error') {
      return 'error';
    }

    return user ? 'authenticated' : 'loading';
  }, [authenticated, ready, syncState, user]);

  const value: AppAuthContextValue = {
    ready,
    authenticated,
    status,
    user: authenticated ? user : null,
    privyUser,
    error,
    ensureSession,
    logout,
    clearError,
  };

  return (
    <AppAuthContext.Provider value={value}>{children}</AppAuthContext.Provider>
  );
}

export function useAppAuth() {
  return useContext(AppAuthContext);
}
