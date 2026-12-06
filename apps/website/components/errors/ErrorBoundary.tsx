'use client';

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import ErrorFallback, { type ErrorFallbackVariant } from './ErrorFallback';
import { reportError } from '@/lib/reportError';

type FallbackRender = (props: { error: Error; reset: () => void }) => ReactNode;

export type ErrorBoundaryProps = {
  children: ReactNode;
  /** Custom fallback. Overrides `variant`. */
  fallback?: ReactNode | FallbackRender;
  /** Built-in fallback style; 'hidden' renders nothing (for decorative parts). */
  variant?: ErrorFallbackVariant | 'hidden';
  /** Name used in logs, e.g. "Header" or "AdminSidebar". */
  name?: string;
  title?: string;
  description?: string;
  homeHref?: string | null;
  homeLabel?: string;
  className?: string;
  /** The boundary resets itself when any of these values change. */
  resetKeys?: unknown[];
  onError?: (error: Error, info: ErrorInfo) => void;
};

type State = { error: Error | null };

const changed = (a: unknown[] = [], b: unknown[] = []) =>
  a.length !== b.length || a.some((v, i) => !Object.is(v, b[i]));

class ErrorBoundaryInner extends Component<ErrorBoundaryProps, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, { boundary: this.props.name, componentStack: info.componentStack });
    this.props.onError?.(error, info);
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.error && changed(prev.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    const { fallback, variant = 'section', title, description, homeHref, homeLabel, className } = this.props;
    if (typeof fallback === 'function') return fallback({ error, reset: this.reset });
    if (fallback !== undefined) return fallback;
    if (variant === 'hidden') return null;

    return (
      <ErrorFallback
        error={error}
        reset={this.reset}
        variant={variant}
        title={title}
        description={description}
        homeHref={variant === 'section' && homeHref === undefined ? null : homeHref}
        homeLabel={homeLabel}
        className={className}
      />
    );
  }
}

/**
 * Catches render errors in its children and shows an error section instead,
 * so one broken part never takes down the rest of the page.
 * Automatically recovers when the user navigates to another route.
 */
export default function ErrorBoundary({ resetKeys = [], ...props }: ErrorBoundaryProps) {
  const pathname = usePathname();
  return <ErrorBoundaryInner {...props} resetKeys={[pathname, ...resetKeys]} />;
}
