'use client';

import { useEffect, useState } from 'react';
import DashboardSidebar from '@/components/ui/DashboardSidebar';
import DashboardHeader from '@/components/ui/DashboardHeader';
import { motion } from 'framer-motion';
import ErrorBoundary from '@/components/errors/ErrorBoundary';

const HostLayout = ({ children }: { children: React.ReactNode }) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setSidebarOpen(window.matchMedia('(min-width: 1024px)').matches);
  }, []);

  return (
    <div className='relative min-h-screen bg-muted/60'>
      <ErrorBoundary name='HostSidebar' variant='inline'>
        <DashboardSidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
        />
      </ErrorBoundary>
      <motion.div
        className='overflow-y-auto scrollbar-hide'
        initial={false}
      >
        <div
          className={`transition-[margin] duration-500 ease-out ${sidebarOpen ? 'lg:ms-64' : 'lg:ms-16'}`}
        >
          <ErrorBoundary name='HostHeader' variant='inline'>
            <DashboardHeader
              sidebarOpen={sidebarOpen}
              setSidebarOpen={setSidebarOpen}
            />
          </ErrorBoundary>
          <main className='p-6'>{children}</main>
        </div>
      </motion.div>
    </div>
  );
};

export default HostLayout;
