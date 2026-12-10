'use client';

import { Quote } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { initials } from '@/components/shared/UserMenu';

// NOTE: placeholder testimonials (unchanged content) — replace with real student feedback.
const reviews = [
  { name: 'Sara Ahmed', university: 'NSU', review: 'One of the best organized tech events I’ve attended! Loved the speakers and the energy.' },
  { name: 'Tariq Hasan', university: 'IUB', review: 'Great chance to meet fellow developers and showcase our hackathon project.' },
  { name: 'Rima Chowdhury', university: 'BRAC', review: 'A colorful event full of talent and culture. Waiting for the next one!' },
];

export default function ReviewsSection() {
  const { t } = useI18n();
  return (
    <section className='bg-background py-16 sm:py-20'>
      <div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'>
        <SectionHeading title={t('reviews.whatStudentsSay', 'What Students Say')} />
        <div className='grid gap-6 md:grid-cols-3'>
          {reviews.map((r) => (
            <figure
              key={r.name}
              className='relative flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs transition-shadow hover:shadow-md'
            >
              <Quote className='size-8 text-primary/25 rtl:-scale-x-100' aria-hidden />
              {/* dir=auto: the quote reads correctly whatever language it is written in */}
              <blockquote dir='auto' className='mt-3 flex-1 text-start leading-relaxed text-foreground'>
                “{r.review}”
              </blockquote>
              <figcaption className='mt-6 flex items-center gap-3 border-t border-border pt-4'>
                <span className='flex size-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary'>
                  {initials(r.name)}
                </span>
                <span>
                  <span className='block text-sm font-semibold'>{r.name}</span>
                  <span className='block text-xs text-muted-foreground'>{r.university}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
