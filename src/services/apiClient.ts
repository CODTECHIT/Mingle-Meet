const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api/v1';

function detectPanel(): 'admin' | 'female' | 'male' | 'user' {
  if (typeof window === 'undefined') return 'user';
  const p = window.location.pathname.toLowerCase();
  if (/^\/admin(\/|$)/.test(p)) return 'admin';
  if (/^\/female(\/|$)/.test(p)) return 'female';
  if (/^\/male(\/|$)/.test(p)) return 'male';
  return 'user';
}

function tokenStorageKey(roleOverride?: 'admin' | 'female' | 'male' | 'user'): string {
  return `mingle_tab_token_${roleOverride ?? detectPanel()}`;
}

let accessToken: string | null = null;
let refreshInFlight: Promise<string | null> | null = null;

export function setAccessToken(
  token: string | null,
  roleOverride?: 'admin' | 'female' | 'male' | 'user'
): void {
  accessToken = token;
  if (typeof window !== 'undefined') {
    const key = tokenStorageKey(roleOverride);
    try {
      if (token) {
        window.sessionStorage.setItem(key, token);
      } else {
        window.sessionStorage.removeItem(key);
      }
    } catch {
      // ignore storage quota/privacy mode errors
    }
  }
}

export function getAccessToken(roleOverride?: 'admin' | 'female' | 'male' | 'user'): string | null {
  if (accessToken) return accessToken;
  if (typeof window !== 'undefined') {
    try {
      const stored = window.sessionStorage.getItem(tokenStorageKey(roleOverride));
      if (stored) {
        accessToken = stored;
        return stored;
      }
    } catch {
      // ignore
    }
  }
  return null;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'x-mingle-panel': detectPanel() },
        credentials: 'include',
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { accessToken?: string };
      if (data.accessToken) {
        setAccessToken(data.accessToken);
        return data.accessToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('x-mingle-panel', detectPanel());
  const token = getAccessToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (res.status === 401 && retry) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return apiRequest<T>(path, options, false);
    }
  }

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((payload as { error?: string }).error || 'Request failed');
  }
  return payload as T;
}
