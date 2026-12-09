'use client';

import { QueryClientProvider } from '@tanstack/react-query';
import { ProgressProvider } from '@bprogress/next/app';
import { MotionConfig } from 'framer-motion';
import { TooltipProvider } from '@/components/ui/tooltip';
import { getQueryClient } from '@/lib/query/queryClient';

export default function Providers({ children }: { children: React.ReactNode }) {
  const client = getQueryClient();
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
