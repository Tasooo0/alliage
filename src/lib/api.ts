import type { PublicBootstrapData } from '../shared/types';

const TOKEN_STORAGE_KEY = 'alliage_admin_token';
let memoryToken: string | null = null;

export function getAdminToken(): string | null {
  if (memoryToken) return memoryToken;
  try {
    const stored = window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (stored) {
      memoryToken = stored;
      return stored;
    }
  } catch {
    // Ignore storage access restrictions inside sandboxed iframes
  }
  return null;
}

export function setAdminToken(token: string | null): void {
  memoryToken = token;
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access restrictions
  }
}

function buildAuthHeaders(
  explicitToken?: string,
  extra?: Record<string, string>
): Record<string, string> {
  const headers: Record<string, string> = { ...(extra || {}) };
  const resolved = explicitToken || getAdminToken();
  if (resolved) {
    headers.Authorization = `Bearer ${resolved}`;
  }
  return headers;
}

export async function fetchBootstrapData(): Promise<PublicBootstrapData> {
  const res = await fetch('/api/bootstrap', { credentials: 'include' });
  if (!res.ok) {
    throw new Error('Impossible de charger les données du portail ALLIAGE.');
  }
  return res.json();
}

export async function apiPost<T = unknown>(
  url: string,
  body: unknown,
  token?: string
): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: buildAuthHeaders(token, { 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/admin/')) {
      setAdminToken(null);
    }
    throw data;
  }
  return data as T;
}

export async function apiPut<T = unknown>(
  url: string,
  body: unknown,
  token?: string
): Promise<T> {
  const res = await fetch(url, {
    method: 'PUT',
    headers: buildAuthHeaders(token, { 'Content-Type': 'application/json' }),
    credentials: 'include',
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/admin/')) {
      setAdminToken(null);
    }
    throw data;
  }
  return data as T;
}

export async function apiDelete(url: string, token?: string): Promise<void> {
  const res = await fetch(url, {
    method: 'DELETE',
    headers: buildAuthHeaders(token),
    credentials: 'include',
  });
  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/admin/')) {
      setAdminToken(null);
    }
    const data = await res.json().catch(() => ({}));
    throw data;
  }
}

export async function apiGet<T = unknown>(url: string, token?: string): Promise<T> {
  const res = await fetch(url, {
    headers: buildAuthHeaders(token),
    credentials: 'include',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && url.startsWith('/api/admin/')) {
      setAdminToken(null);
    }
    throw data;
  }
  return data as T;
}
