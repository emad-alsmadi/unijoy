// Unified API base helpers
const REAL_BACKEND_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === 'development'
    ? 'http://localhost:8080'
    : 'https://unijoy.onrender.com');

// In the browser, go through Next.js rewrites (same-origin) to avoid CORS.
// On the server, call the backend directly.
export const API_BASE_URL =
  typeof window === 'undefined' ? REAL_BACKEND_BASE_URL : '/api/backend';

export type ApiOptions = RequestInit & {
  token?: string;
  signal?: AbortSignal;
  onError?: (error: Error) => void;
};

export class ApiError extends Error {
  status?: number;
  /** Machine-readable reason from the API's `error` field, e.g. "EMAIL_NOT_VERIFIED". */
  code?: string;

  constructor(message: string, status?: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** The API's machine-readable error code (`{ error: "EMAIL_NOT_VERIFIED" }`), if any. */
export function extractBackendCode(text: string): string | undefined {
  try {
    const parsed = JSON.parse(text);
    return typeof parsed?.error === 'string' && /^[A-Z_]+$/.test(parsed.error) ? parsed.error : undefined;
  } catch {
    return undefined;
  }
}

interface BackendErrorResponse {
  message?: string;
  error?: string;
  errors?: string[];
  data?: unknown;
}

export function extractBackendMessage(text: string): string {
  const trimmed = (text || '').trim();
  if (!trimmed) return 'Request failed';

  const looksLikeJson = trimmed.startsWith('{') || trimmed.startsWith('[');
  if (!looksLikeJson) return trimmed;

  try {
    const parsed = JSON.parse(trimmed) as BackendErrorResponse;

    if (typeof parsed === 'string') return parsed;

    // Field-level validation reasons (express-validator `data[].msg`) are more useful
    // than the generic top-level "Validation failed", so they win when present.
    if (Array.isArray(parsed?.data) && parsed.data.length > 0) {
      const msgs = [
        ...new Set(
          parsed.data
            .map((e) => e?.msg)
            .filter(Boolean)
            .map(String),
        ),
      ];
      if (msgs.length) return msgs.join('\n');
    }

    if (parsed?.message && typeof parsed.message === 'string') {
      return parsed.message;
    }

    if (parsed?.error && typeof parsed.error === 'string') return parsed.error;
    if (parsed?.errors && typeof parsed.errors === 'string')
      return parsed.errors;

    return trimmed;
  } catch {
    return trimmed;
  }
}

export interface ApiRequestOptions extends ApiOptions {
  token?: string;
  signal?: AbortSignal;
  onError?: (error: Error) => void;
}

let sessionEndedHandler: ((err: ApiError) => void) | null = null;

/**
 * Register what happens when the API rejects the signed-in user's token
 * (AuthContext clears the local session and sends the user to the login page).
 */
export function setSessionEndedHandler(handler: ((err: ApiError) => void) | null) {
  sessionEndedHandler = handler;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { token, headers, signal, onError, ...rest } = options;
  const url = `${API_BASE_URL}${endpoint}`;
  const isFormData =
    typeof FormData !== 'undefined' && rest?.body instanceof FormData;

  const finalHeaders: HeadersInit = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(headers || {}),
  };

  if (!isFormData) {
    if (!(finalHeaders as Record<string, string>)['Content-Type']) {
      ;(finalHeaders as Record<string, string>)['Content-Type'] = 'application/json';
    }
  }

  const config: RequestInit = {
    headers: finalHeaders,
    cache: 'no-store',
    signal,
    ...rest,
  };
  try {
    const res = await fetch(url, config);
    if (!res.ok) {
      let message = res.statusText;
      let code: string | undefined;
      try {
        const text = await res.text();
        if (text.includes('<!DOCTYPE html>')) {
          message = `Server error: ${res.status} ${res.statusText}`;
        } else {
          message = extractBackendMessage(text);
          code = extractBackendCode(text);
        }
      } catch {}
      const err = new ApiError(message || 'Request failed', res.status, code);
      // A request that carried a token was refused as unauthenticated: the session
      // was ended on the server (logout elsewhere, password reset, expiry...).
      if (res.status === 401 && token && typeof window !== 'undefined') {
        sessionEndedHandler?.(err);
      }
      onError?.(err);
      throw err;
    }
    // Some endpoints may return empty body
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
    onError?.(err);
    throw err;
  }
}

export async function apiMultipart<T>(
  endpoint: string,
  formData: FormData,
  options: ApiRequestOptions = {},
) {
  // Intentionally do not set Content-Type so browser sets proper boundary
  const { token, signal, ...rest } = options;
  return apiRequest<T>(endpoint, {
    method: rest.method || 'POST',
    body: formData,
    token,
    signal,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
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
