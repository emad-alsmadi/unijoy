import AuthShell from '@/components/auth/AuthShell';

/** Every /auth/* screen is a standalone, full-screen page (no site header/footer). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <AuthShell>{children}</AuthShell>;
}
