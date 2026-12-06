'use client';

import { startTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ErrorFallback, { type ErrorFallbackProps } from './ErrorFallback';
import { reportError } from '@/lib/reportError';

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
  name?: string;
} & Pick<ErrorFallbackProps, 'variant' | 'homeHref' | 'homeLabel' | 'className'>;

/** Body of every Next.js `error.tsx`: logs the error and renders the fallback with a working retry. */
export default function RouteError({ error, reset, name, variant = 'page', ...rest }: Props) {
  const router = useRouter();

  useEffect(() => {
    reportError(error, { boundary: name ?? 'route' });
  }, [error, name]);

  // reset() alone only re-renders on the client; refresh() also re-fetches
  // server components, so errors thrown on the server can recover too.
  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return <ErrorFallback error={error} reset={retry} variant={variant} {...rest} />;
}
