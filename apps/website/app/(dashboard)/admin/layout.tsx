import { cookies } from 'next/headers';
import DashboardShell from '@/components/dashboard/DashboardShell';

const AdminLayout = async ({ children }: { children: React.ReactNode }) => {
  // The sidebar remembers whether it was collapsed (cookie written by SidebarProvider).
  const defaultOpen = (await cookies()).get('sidebar_state')?.value !== 'false';
  return (
    <DashboardShell name='Admin' defaultOpen={defaultOpen}>
      {children}
    </DashboardShell>
  );
};

export default AdminLayout;
