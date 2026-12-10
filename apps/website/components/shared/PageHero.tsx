'use client';
import Image, { type StaticImageData } from 'next/image';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

/** Compact branded header for inner pages (About, Contact, …). */
export function PageHero({
  eyebrow,
  title,
  description,
  image,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  image?: StaticImageData;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('relative isolate overflow-hidden text-white', className)}>
      {image && <Image src={image} alt='' fill priority sizes='100vw' className='-z-20 object-cover' />}
      <div aria-hidden className='absolute inset-0 -z-10 bg-brand-gradient opacity-90' />
      <div aria-hidden className='bg-grid absolute inset-0 -z-10 text-white opacity-15' />
      <div className='mx-auto max-w-4xl px-4 pt-16 pb-20 text-center sm:px-6 sm:pt-20 sm:pb-24'>
        {eyebrow && (
          <motion.span
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className='inline-flex rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold backdrop-blur sm:text-sm'
          >
            {eyebrow}
          </motion.span>
        )}
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05, duration: 0.45 }}
          className='mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl'
        >
          {title}
        </motion.h1>
        {description && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15 }}
            className='mx-auto mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg'
          >
            {description}
          </motion.p>
        )}
        {children}
      </div>
      <div aria-hidden className='absolute inset-x-0 bottom-0 h-12 bg-gradient-to-b from-transparent to-background' />
    </section>
  );
}

export default PageHero;
