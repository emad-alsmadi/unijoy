import { API_BASE_URL } from '@/lib/api/base';

/** Absolute URL of a file the API serves (e.g. an event image stored as "images\\x.png"). */
export function apiAssetUrl(path?: string | null): string {
  return encodeURI(`${API_BASE_URL}/${(path || '').replace(/\\/g, '/')}`);
}
