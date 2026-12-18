import { createAuthClient, type AuthClient, type AuthStorage } from '@mini/core/auth';
import type { GoogleSignInRequest, RefreshRequest } from '@mini/contracts';
import { cmsConfig } from './config';

const storageKey = 'mini-trade-cms-auth';

const storage: AuthStorage = {
  async read() {
    return localStorage.getItem(storageKey);
  },
  async write(value) {
    localStorage.setItem(storageKey, value);
  },
  async clear() {
    localStorage.removeItem(storageKey);
  },
};

function post(
  path: '/auth/google' | '/auth/refresh' | '/auth/logout',
  body: GoogleSignInRequest | RefreshRequest,
  credentials: 'include' | 'omit',
) {
  const controller = new AbortController();
  const response = fetch(`${cmsConfig.apiUrl ?? ''}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials,
    body: JSON.stringify(body),
    signal: controller.signal,
  });
  return { response, cancel: () => controller.abort() };
}

export function createCmsAuth(): AuthClient {
  return createAuthClient({
    platform: 'web',
    storage,
    post,
    after(ms, run) {
      const timer = window.setTimeout(run, ms);
      return () => window.clearTimeout(timer);
    },
  });
}

export type GoogleCredential = { credential?: string };
export type GoogleIdentity = {
  accounts: {
    id: {
      initialize(options: {
        client_id: string;
        callback: (response: GoogleCredential) => void;
      }): void;
      prompt(): void;
    };
  };
};

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

let googleScript: Promise<void> | undefined;

export function loadGoogleIdentity(): Promise<void> {
  if (window.google) return Promise.resolve();
  if (googleScript) return googleScript;
  googleScript = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Google sign-in could not be loaded'));
    document.head.appendChild(script);
  });
  return googleScript;
}
