import { Canvas } from '@radix-ui/react-dialog';
import { Sidebar, SidebarTrigger, SidebarDrawer} from '@/components/ui/sidebar';
import { Topbar } from '@/components/ui/topbar';
import { MenuItem } from '@/components/ui/menu-item';
import { useState } from 'react';

export const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar open={open} onOpenChange={setOpen} />
      <div className="flex flex-col min-h-screen overflow-hidden">
        <Topbar />
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};