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
  const panel = roleOverride ?? detectPanel();
  if (panel === 'admin') return 'mingle_admin_token';
  if (panel === 'female') return 'mingle_female_token';
  if (panel === 'male') return 'mingle_male_token';
  return 'mingle_user_token';
}

function readStoredToken(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    const key = tokenStorageKey();
    return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

let accessToken: string | null = readStoredToken();

export function setAccessToken(
  token: string | null,
  roleOverride?: 'admin' | 'female' | 'male' | 'user'
): void {
  accessToken = token;
  try {
    if (typeof window !== 'undefined') {
      const key = tokenStorageKey(roleOverride);
      if (token) {
        window.localStorage.setItem(key, token);
        window.sessionStorage.setItem(key, token);
      } else {
        window.localStorage.removeItem(key);
        window.sessionStorage.removeItem(key);
      }
    }
  } catch {
    // ignore storage errors
  }
}

export function getAccessToken(): string | null {
  return accessToken;
}

async function refreshAccessToken(): Promise<string | null> {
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
  }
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
  const activeToken = accessToken || readStoredToken();
  if (activeToken) {
    accessToken = activeToken;
    headers.set('Authorization', `Bearer ${activeToken}`);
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
