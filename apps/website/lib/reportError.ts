/**
 * Single place where caught UI errors are reported.
 * Hook an error-tracking service (Sentry, LogRocket, ...) in here when one is added.
 */
export function reportError(error: unknown, context?: { boundary?: string; componentStack?: string | null }) {
  if (typeof window === 'undefined') return;
  console.error(`[ErrorBoundary${context?.boundary ? `:${context.boundary}` : ''}]`, error);
  if (context?.componentStack && process.env.NODE_ENV !== 'production') {
    console.error(context.componentStack);
  }
}
