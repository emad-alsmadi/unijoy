import { cookies } from 'next/headers';
import DashboardShell from '@/components/dashboard/DashboardShell';

const HostLayout = async ({ children }: { children: React.ReactNode }) => {
  const defaultOpen = (await cookies()).get('sidebar_state')?.value !== 'false';
  return (
    <DashboardShell name='Host' defaultOpen={defaultOpen}>
      {children}
    </DashboardShell>
  );
};

export default HostLayout;
