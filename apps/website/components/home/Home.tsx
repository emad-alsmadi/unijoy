import { HeroSection } from '@/components/ui/HeroSection';
import EventCategories from '@/components/ui/EventCategories';
import UpcomingEvents from '@/components/ui/UpcomingEvents';
import AddEventSection from '@/components/ui/AddEventSection';
import ReviewsSection from '@/components/ui/ReviewsSection';
import ErrorBoundary from '@/components/errors/ErrorBoundary';

const sectionFallback = 'container mx-auto px-4 py-8';

export default function EventHome({
  initialUpcomingEvents,
}: {
  initialUpcomingEvents?: any[];
}) {
  return (
    <main className='bg-card text-foreground'>
      <ErrorBoundary name='HeroSection' className={sectionFallback}>
        <HeroSection />
      </ErrorBoundary>
      <ErrorBoundary name='EventCategories' className={sectionFallback}>
        <EventCategories />
      </ErrorBoundary>
      <ErrorBoundary name='UpcomingEvents' className={sectionFallback}>
        <UpcomingEvents initialEvents={initialUpcomingEvents as any} />
      </ErrorBoundary>
      <ErrorBoundary name='AddEventSection' className={sectionFallback}>
        <AddEventSection />
      </ErrorBoundary>
      {/* <PastEvents /> */}
      <ErrorBoundary name='ReviewsSection' className={sectionFallback}>
        <ReviewsSection />
      </ErrorBoundary>
    </main>
  );
}
