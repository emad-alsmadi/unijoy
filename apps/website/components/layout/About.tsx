'use client';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, MapPin, Search, Star, Ticket, Users, type LucideIcon } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/shared/PageHero';
import { SectionHeading } from '@/components/shared/SectionHeading';
import { initials } from '@/components/shared/UserMenu';
import universityImage from '@/public/images/1 (16).jpg';
import bgImage from '@/public/bg-about.png';

type Feature = { icon: LucideIcon; title: string; text: string; tint: string };

const About = () => {
  const { t } = useI18n();
  // userRole (set after mount) rather than token (read from the cookie during the first
  // client render): the page is server-rendered, so the first render must match the server.
  const { userRole } = useAuth();

  const features: Feature[] = [
    { icon: Calendar, title: t('about.eventDiscovery', 'Event Discovery'), text: t('about.eventDiscoveryDesc', 'Explore hundreds of academic, cultural, and social events from Yarmouk and other universities.'), tint: 'bg-chart-1/10 text-chart-1' },
    { icon: Ticket, title: t('about.easyRegistration', 'Easy Registration'), text: t('about.easyRegistrationDesc', 'Secure your spot with just a few clicks. Get instant confirmation and reminders.'), tint: 'bg-chart-2/10 text-chart-2' },
    { icon: Users, title: t('about.communityBuilding', 'Community Building'), text: t('about.communityBuildingDesc', 'Connect with like-minded students and faculty across different departments.'), tint: 'bg-chart-4/10 text-chart-4' },
    { icon: Search, title: t('about.smartSearch', 'Smart Search'), text: t('about.smartSearchDesc', "Advanced filters to find exactly what you're looking for by date, category, or location."), tint: 'bg-chart-3/10 text-chart-3' },
  ];

  // NOTE: placeholder testimonials (unchanged content) — replace with real quotes.
  const testimonials = [
    { name: t('about.testimonial1Name', 'Dr. Ahmed Al-Masri'), date: t('about.testimonial1Date', '15 June 2024'), comment: t('about.testimonial1Comment', 'UniJoy revolutionized how we manage university events. The platform is intuitive and saved us countless hours of organization.'), rating: 5 },
    { name: t('about.testimonial2Name', 'Prof. Sarah Johnson'), date: t('about.testimonial2Date', '2 July 2024'), comment: t('about.testimonial2Comment', 'Our student engagement increased by 40% after using UniJoy for event management. Highly recommended for academic institutions.'), rating: 4 },
    { name: t('about.testimonial3Name', 'Mohammed Kareem'), date: t('about.testimonial3Date', '10 August 2024'), comment: t('about.testimonial3Comment', 'As a student, I love how easy it is to discover and register for events. The interface is clean and user-friendly.'), rating: 5 },
  ];

  return (
    <div className='bg-background text-foreground'>
      <PageHero
        image={bgImage}
        eyebrow='UniJoy'
        title={t('about.title', 'About UniJoy')}
        description={t('about.description', 'The ultimate platform for exploring and managing university events at Yarmouk Private University and beyond.')}
      />

      {/* Features */}
      <section className='mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8'>
        <SectionHeading title={t('about.features', 'Our Platform Features')} />
        <div className='grid gap-5 sm:grid-cols-2 lg:grid-cols-4'>
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ delay: i * 0.06, duration: 0.4 }}
              className='rounded-2xl border border-border bg-card p-6 shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md'
            >
              <span className={`flex size-12 items-center justify-center rounded-xl ${f.tint}`}>
                <f.icon className='size-6' />
              </span>
              <h3 className='mt-5 text-lg font-semibold'>{f.title}</h3>
              <p className='mt-2 text-sm leading-relaxed text-muted-foreground'>{f.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Home campus */}
      <section className='border-y border-border bg-muted/40 py-16 sm:py-20'>
        <div className='mx-auto max-w-5xl px-4 sm:px-6'>
          <SectionHeading title={t('about.universityPartners', 'Our University Partners')} />
          <div className='flex flex-col items-center gap-6 overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-sm sm:flex-row sm:p-8'>
            <div className='relative size-28 shrink-0 overflow-hidden rounded-2xl ring-1 ring-border'>
              <Image src={universityImage} alt={t('about.yarmouk', 'Yarmouk Private University')} fill sizes='112px' className='object-cover' />
            </div>
            <div className='text-center sm:text-start'>
              <h3 className='text-xl font-bold'>{t('about.yarmoukUniversity', 'Yarmouk Private University')}</h3>
              <p className='mt-1 text-muted-foreground'>{t('about.premierInst', 'Premier educational institution in Syria')}</p>
              <p className='mt-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground'>
                <MapPin className='size-4 text-primary' />
                {t('contactInfo.locationValue', 'Damascus, Syria')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className='mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8'>
        <SectionHeading title={t('about.testimonials', 'What People Say')} />
        <div className='grid gap-6 md:grid-cols-3'>
          {testimonials.map((r) => (
            <figure key={r.name} className='flex flex-col rounded-2xl border border-border bg-card p-6 shadow-xs'>
              <div className='flex gap-0.5' aria-label={`${r.rating}/5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={i < r.rating ? 'size-4 fill-warning text-warning' : 'size-4 text-muted-foreground/30'}
                  />
                ))}
              </div>
              <blockquote dir='auto' className='mt-4 flex-1 text-start leading-relaxed'>
                “{r.comment}”
              </blockquote>
              <figcaption className='mt-6 flex items-center gap-3 border-t border-border pt-4'>
                <span className='flex size-10 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary'>
                  {initials(r.name)}
                </span>
                <span>
                  <span className='block text-sm font-semibold'>{r.name}</span>
                  <span className='block text-xs text-muted-foreground'>{r.date}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className='px-4 pb-20 sm:px-6'>
        <div className='relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-brand-gradient p-8 text-center text-white shadow-xl sm:p-12'>
          <div aria-hidden className='bg-grid absolute inset-0 text-white opacity-15' />
          <div className='relative'>
            <h2 className='text-2xl font-bold sm:text-3xl'>
              {t('about.ctaTitle', 'Ready to Transform Your University Experience?')}
            </h2>
            <p className='mx-auto mt-3 max-w-2xl text-white/85'>
              {t('about.ctaDesc', 'Join thousands of students and faculty already using UniJoy to discover and manage university events.')}
            </p>
            <Button asChild size='lg' className='mt-7 h-12 rounded-full bg-white px-7 text-primary hover:bg-white/90'>
              <Link href={userRole ? '/events' : '/auth/signup/user'}>
                {t('about.ctaButton', 'Get Started Now')}
                <ArrowLeft className='ltr:rotate-180' />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
