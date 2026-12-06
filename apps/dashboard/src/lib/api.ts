// Unified API helpers for dashboard (Vite + React)
const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'development'
    ? 'http://localhost:8080'
    : 'https://unijoy.onrender.com');

export type ApiOptions = RequestInit & {
  token?: string;
  signal?: AbortSignal;
  onError?: (error: Error) => void;
};

export class ApiError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

interface BackendErrorResponse {
  message?: string;
  error?: string;
  errors?: string[];
  data?: unknown;
}

function extractBackendMessage(text: string): string {
  const trimmed = (text || '').trim();
  if (!trimmed) return 'Request failed';

  const looksLikeJson = trimmed.startsWith('{') || trimmed.startsWith('[');
  if (!looksLikeJson) return trimmed;

  try {
    const parsed = JSON.parse(trimmed) as BackendErrorResponse;

    if (typeof parsed === 'string') return parsed;

    if (parsed?.message && typeof parsed.message === 'string') {
      return parsed.message;
    }

    if (Array.isArray(parsed?.data) && parsed.data.length > 0) {
      const msgs = parsed.data
        .map((e) => e?.msg)
        .filter(Boolean)
        .map(String);
      if (msgs.length) return msgs.join('\n');
    }

    if (parsed?.error && typeof parsed.error === 'string') return parsed.error;
    if (parsed?.errors && typeof parsed.errors === 'string')
      return parsed.errors;

    return trimmed;
  } catch {
    return trimmed;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiOptions = {},
): Promise<T> {
  const { token, ...rest } = options;
  const url = `${BASE_URL}/api${endpoint}`;
  const isFormData =
    typeof FormData !== 'undefined' && rest.body instanceof FormData;

  const finalHeaders: HeadersInit = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(rest.headers || {}),
  };

  if (!isFormData) {
    if (!(finalHeaders as Record<string, string>)['Content-Type']) {
      ;(finalHeaders as Record<string, string>)['Content-Type'] = 'application/json';
    }
  }

  const config: RequestInit = {
    headers: finalHeaders,
    cache: 'no-store',
    ...rest,
  };

  try {
    const res = await fetch(url, config);
    if (!res.ok) {
      let message = res.statusText;
      try {
        const text = await res.text();
        if (text.includes('<!DOCTYPE html>')) {
          message = `Server error: ${res.status} ${res.statusText}`;
        } else {
          message = extractBackendMessage(text);
        }
      } catch {}
      const err = new ApiError(message || 'Request failed', res.status);
      options.onError?.(err);
      throw err;
    }
    try {
      return (await res.json()) as T;
    } catch {
      return undefined as unknown as T;
    }
  } catch (e) {
    const err =
      e instanceof ApiError
        ? e
        : e instanceof Error
          ? new ApiError(e.message || 'Network error', 0)
          : new ApiError('Network error', 0);
    options.onError?.(err);
    throw err;
  }
}

export const get = <T>(endpoint: string, options?: ApiOptions) =>
  apiRequest<T>(endpoint, { ...(options || {}), method: 'GET' });
export const post = <T>(
  endpoint: string,
  body?: unknown,
  options?: ApiOptions,
) =>
  apiRequest<T>(endpoint, {
    ...(options || {}),
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
export const put = <T>(
  endpoint: string,
  body?: unknown,
  options?: ApiOptions,
) =>
  apiRequest<T>(endpoint, {
    ...(options || {}),
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  });
export const del = <T>(endpoint: string, options?: ApiOptions) =>
  apiRequest<T>(endpoint, { ...(options || {}), method: 'DELETE' });