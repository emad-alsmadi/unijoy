/**
 * The error type thrown by every API call (status + message from the server).
 * Re-exported here so UI code can tell errors apart (404, 409...) without importing the HTTP client.
 */
export { ApiError } from '@/lib/api/base';
