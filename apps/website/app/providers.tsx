'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ProgressProvider } from '@bprogress/next/app';
import { MotionConfig } from 'framer-motion';
import { useState } from 'react';
import { TooltipProvider } from '@/components/ui/tooltip';

export default function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      {/* Thin top bar while navigating between routes. */}
      <ProgressProvider
        height='3px'
        color='var(--primary)'
        options={{ showSpinner: false }}
        shallowRouting
      >
        {/* Every framer-motion animation respects the OS "reduce motion" setting. */}
        <MotionConfig reducedMotion='user'>
          <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
        </MotionConfig>
      </ProgressProvider>
    </QueryClientProvider>
  );
}
