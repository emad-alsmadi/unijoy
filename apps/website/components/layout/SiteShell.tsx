import ErrorBoundary from '@/components/errors/ErrorBoundary';
import SiteHeader from '@/components/layout/site-header/SiteHeader';
import Footer from '@/components/layout/Footer';

/** Public chrome: sticky header + page + footer. Used by the (site) and (auth) route groups. */
export default function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <div className='flex min-h-dvh flex-col'>
      <ErrorBoundary name='Header' variant='inline'>
        <SiteHeader />
      </ErrorBoundary>
      <main id='main' className='flex-1'>
        {children}
      </main>
      <ErrorBoundary name='Footer' variant='inline'>
        <Footer />
      </ErrorBoundary>
    </div>
  );
}
