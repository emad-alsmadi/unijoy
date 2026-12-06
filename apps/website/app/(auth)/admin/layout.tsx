'use client';

import { useEffect, useState } from 'react';
import DashboardSidebar from '@/components/ui/DashboardSidebar';
import DashboardHeader from '@/components/ui/DashboardHeader';
import { motion } from 'framer-motion';
import ErrorBoundary from '@/components/errors/ErrorBoundary';

const AdminLayout = ({ children }: { children: React.ReactNode }) => {
  const [mounted, setMounted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSidebarOpen(window.matchMedia('(min-width: 1024px)').matches);
  }, []);

  return (
    <div className='relative min-h-screen bg-muted/60'>
      {/* Sidebar mounts itself fixed; no wrapper needed to avoid blocking content */}
      <ErrorBoundary name='AdminSidebar' variant='inline'>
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
          className={`transition-[margin] duration-500 ease-out ${
            mounted ? (sidebarOpen ? 'lg:ms-64' : 'lg:ms-16') : ''
          }`}
        >
          <ErrorBoundary name='AdminHeader' variant='inline'>
            <DashboardHeader
              sidebarOpen={sidebarOpen}
              setSidebarOpen={setSidebarOpen}
            />
          </ErrorBoundary>
          <main>{children}</main>
        </div>
      </motion.div>
    </div>
  );
};
export default AdminLayout;
