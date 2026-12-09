'use client';

import ErrorBoundary from '@/components/errors/ErrorBoundary';
import DashboardHeader from '@/components/ui/DashboardHeader';
import { AppSidebar } from '@/components/dashboard/AppSidebar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

type Props = {
  children: React.ReactNode;
  /** Initial expanded state, read from the `sidebar_state` cookie by the layout. */
  defaultOpen?: boolean;
  /** Name used by the error boundaries ("Admin" / "Host"). */
  name: string;
};

/** Admin / host console chrome: collapsible sidebar + sticky header. No public footer. */
export default function DashboardShell({ children, defaultOpen = true, name }: Props) {
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <ErrorBoundary name={`${name}Sidebar`} variant='inline'>
        <AppSidebar />
      </ErrorBoundary>
      <SidebarInset className='min-w-0 bg-muted/40'>
        <ErrorBoundary name={`${name}Header`} variant='inline'>
          <DashboardHeader />
        </ErrorBoundary>
        <main id='main' className='flex-1 p-4 sm:p-6'>
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
