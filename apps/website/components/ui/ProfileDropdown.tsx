'use client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/context/AuthContext';
import { User, LogOut, Settings } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/context/I18nContext';
export function ProfileDropdown({
  user,
  userRole,
}: {
  user: { name?: string; className?: string };
  userRole: string;
}) {
  const { t } = useI18n();
  const router = useRouter();

  const { logout, detailsProfile } = useAuth();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className='w-10 h-10 rounded-full overflow-hidden border-2 border-primary shadow-md focus:outline-none focus:ring-2 focus:ring-primary transition'>
          <User className='text-primary w-full h-full p-2' />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className='z-[999] w-48 mt-2 shadow-lg bg-card border border-border rounded-xl text-sm'>
        <div className='px-3 py-2'>

          <p className='font-medium text-foreground'>{detailsProfile?.name}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className='cursor-pointer hover:bg-muted'
          onClick={() => router.push('/profile')}
        >
          <User className='w-4 h-4 me-2 text-primary' /> {t('common.profile', 'Profile')}
        </DropdownMenuItem>
        <DropdownMenuItem
          className='cursor-pointer hover:bg-muted'

          onClick={() => router.push(`/${userRole}/events`)}
        >
          <Settings className='w-4 h-4 me-2 text-primary' /> {t('common.dashboard', 'Dashboard')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className='cursor-pointer text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15'

          onClick={logout}
        >
          <LogOut className='rtl:-scale-x-100 w-4 h-4 me-2' /> {t('common.logout', 'Logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
