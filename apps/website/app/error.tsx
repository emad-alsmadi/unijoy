'use client';

import RouteError from '@/components/errors/RouteError';

/** Catches errors in any page; the site header and footer stay usable. */
export default function RootError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <RouteError error={error} reset={reset} name='page' variant='page' homeHref='/' />;
}
