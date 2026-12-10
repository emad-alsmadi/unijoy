import { HeroSection } from '@/components/ui/HeroSection';
import EventCategories from '@/components/ui/EventCategories';
import UpcomingEvents from '@/components/ui/UpcomingEvents';
import AddEventSection from '@/components/ui/AddEventSection';
import ReviewsSection from '@/components/ui/ReviewsSection';
import HowItWorks from '@/components/home/HowItWorks';
import ErrorBoundary from '@/components/errors/ErrorBoundary';

const sectionFallback = 'container mx-auto px-4 py-8';

export default function EventHome() {
  return (
    <div className='bg-background text-foreground'>
      <ErrorBoundary name='HeroSection' className={sectionFallback}>
        <HeroSection />
      </ErrorBoundary>
      <ErrorBoundary name='UpcomingEvents' className={sectionFallback}>
        <UpcomingEvents />
      </ErrorBoundary>
      <ErrorBoundary name='HowItWorks' className={sectionFallback}>
        <HowItWorks />
      </ErrorBoundary>
      <ErrorBoundary name='EventCategories' className={sectionFallback}>
        <EventCategories />
      </ErrorBoundary>
      <ErrorBoundary name='AddEventSection' className={sectionFallback}>
        <AddEventSection />
      </ErrorBoundary>
      <ErrorBoundary name='ReviewsSection' className={sectionFallback}>
        <ReviewsSection />
      </ErrorBoundary>
    </div>
  );
}
