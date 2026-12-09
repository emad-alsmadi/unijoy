import SiteShell from '@/components/layout/SiteShell';

/**
 * Signed-in pages that keep the public chrome (events, profile, create, user/*).
 * Note: despite the group name, the sign-in screens live in app/auth/ (AuthShell),
 * and the admin/host consoles live in app/(dashboard)/ (DashboardShell).
 */
export default function SignedInLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
