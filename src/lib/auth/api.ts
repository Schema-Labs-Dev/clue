import {AUTH_API_BASE_URL} from './constants';
import type {AuthMeResponse, AuthSyncResponse} from './types';

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as {message?: string | string[]};

    if (Array.isArray(payload.message)) {
      return payload.message.join(', ');
    }

    if (payload.message) {
      return payload.message;
    }
  } catch {}

  return `Request failed with status ${response.status}.`;
}

async function authRequest<T>(
  path: string,
  options: RequestInit,
  accessToken: string,
  identityToken?: string
): Promise<T> {
  const response = await fetch(`${AUTH_API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
      ...(identityToken ? {'privy-id-token': identityToken} : {}),
      ...options.headers,
    },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as T;
}

export function syncAuthSession(
  accessToken: string,
  identityToken: string
): Promise<AuthSyncResponse> {
  return authRequest<AuthSyncResponse>(
    '/auth/sync',
    {
      method: 'POST',
      body: JSON.stringify({}),
    },
    accessToken,
    identityToken
  );
}

export function getAuthMe(accessToken: string): Promise<AuthMeResponse> {
  return authRequest<AuthMeResponse>(
    '/auth/me',
    {
      method: 'GET',
    },
    accessToken
  );
}

export function logoutFromBackend(accessToken: string): Promise<void> {
  return authRequest<void>(
    '/auth/logout',
    {
      method: 'POST',
      body: JSON.stringify({}),
    },
    accessToken
  );
}
