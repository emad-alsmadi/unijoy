'use client';
import { useState } from 'react';
import { Clock, Mail, MapPin, Phone, Send, type LucideIcon } from 'lucide-react';
import { motion } from 'framer-motion';
import { useI18n } from '@/context/I18nContext';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { PageHero } from '@/components/shared/PageHero';

const CONTACT_EMAIL = 'contact@unijoy.com';
const CONTACT_PHONE = '+963 996 171 681';

type Info = { icon: LucideIcon; title: string; value: string; href?: string; ltr?: boolean };

export default function ContactPage() {
  const { t } = useI18n();
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});

  const info: Info[] = [
    { icon: Phone, title: t('contactInfo.phone', 'Phone'), value: CONTACT_PHONE, href: `tel:${CONTACT_PHONE.replace(/\s/g, '')}`, ltr: true },
    { icon: Mail, title: t('contactInfo.email', 'Email'), value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}`, ltr: true },
    { icon: MapPin, title: t('contactInfo.location', 'Location'), value: t('contactInfo.locationValue', 'Damascus, Syria') },
    { icon: Clock, title: t('contactInfo.hours', 'Hours'), value: t('contactInfo.hoursValue', 'Sun - Thu, 9AM - 4PM') },
  ];

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  // There is no contact endpoint in the API, so the form hands the message to the
  // visitor's own email app (nothing is "sent" behind their back).
  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = t('contact.error_fullName', 'The name is required');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = t('validation.invalidEmailAddress', 'Invalid email address');
    if (!form.message.trim()) next.message = t('contact.error_message', 'The message is required');
    setErrors(next);
    if (Object.keys(next).length) return;

    const subject = `UniJoy — ${form.name.trim()}`;
    const body = `${form.message.trim()}\n\n— ${form.name.trim()} <${form.email.trim()}>`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div className='bg-background text-foreground'>
      <PageHero
        title={t('contactInfo.heading', 'Get in Touch')}
        description={t('contactInfo.subheading', "We'd love to hear from you!")}
      />

      <div className='mx-auto -mt-10 max-w-7xl px-4 pb-20 sm:px-6 lg:px-8'>
        {/* Contact details */}
        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
          {info.map((it, i) => {
            const content = (
              <>
                <span className='flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary'>
                  <it.icon className='size-5' />
                </span>
                <span className='min-w-0'>
                  <span className='block text-xs font-medium text-muted-foreground'>{it.title}</span>
                  <span dir={it.ltr ? 'ltr' : undefined} className='block font-semibold break-words'>
                    {it.value}
                  </span>
                </span>
              </>
            );
            const cls =
              'relative flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-all';
            return (
              <motion.div
                key={it.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
              >
                {it.href ? (
                  <a href={it.href} className={`${cls} hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md`}>
                    {content}
                  </a>
                ) : (
                  <div className={cls}>{content}</div>
                )}
              </motion.div>
            );
          })}
        </div>

        <div className='mt-10 grid gap-8 lg:grid-cols-[1.1fr_1fr]'>
          {/* Form */}
          <section className='rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8'>
            <h2 className='text-2xl font-bold'>{t('contactInfo.sendMessage', 'Send us a Message')}</h2>
            <p className='mt-1 text-sm text-muted-foreground'>
              {t('ui.contact.mailHint', 'Your email app will open with the message ready to send.')}
            </p>
            <form onSubmit={onSubmit} noValidate className='mt-6 grid gap-5'>
              <div className='grid gap-5 sm:grid-cols-2'>
                <div className='grid gap-2'>
                  <Label htmlFor='c-name'>{t('contactInfo.yourName', 'Your Name')}</Label>
                  <Input
                    id='c-name'
                    autoComplete='name'
                    value={form.name}
                    onChange={set('name')}
                    aria-invalid={Boolean(errors.name)}
                    className='h-11 rounded-xl'
                  />
                  {errors.name && <p className='text-sm text-destructive'>{errors.name}</p>}
                </div>
                <div className='grid gap-2'>
                  <Label htmlFor='c-email'>{t('contactInfo.yourEmail', 'Your Email')}</Label>
                  <Input
                    id='c-email'
                    type='email'
                    dir='ltr'
                    autoComplete='email'
                    value={form.email}
                    onChange={set('email')}
                    aria-invalid={Boolean(errors.email)}
                    className='h-11 rounded-xl'
                  />
                  {errors.email && <p className='text-sm text-destructive'>{errors.email}</p>}
                </div>
              </div>
              <div className='grid gap-2'>
                <Label htmlFor='c-msg'>{t('ui.contact.message', 'Message')}</Label>
                <Textarea
                  id='c-msg'
                  rows={6}
                  placeholder={t('contactInfo.yourMessage', 'Your Message...')}
                  value={form.message}
                  onChange={set('message')}
                  aria-invalid={Boolean(errors.message)}
                  className='min-h-36 resize-y rounded-xl'
                />
                {errors.message && <p className='text-sm text-destructive'>{errors.message}</p>}
              </div>
              <Button type='submit' size='lg' className='h-12 rounded-xl text-base font-semibold'>
                <Send className='rtl:-scale-x-100' />
                {t('contactInfo.submit', 'Send Message')}
              </Button>
            </form>
          </section>

          {/* Map */}
          <section className='overflow-hidden rounded-3xl border border-border bg-card shadow-sm'>
            <iframe
              title={t('contactInfo.location', 'Location')}
              src='https://maps.google.com/maps?q=damascus&t=&z=13&ie=UTF8&iwloc=&output=embed'
              className='h-full min-h-80 w-full border-0'
              loading='lazy'
              referrerPolicy='no-referrer-when-downgrade'
            />
          </section>
        </div>
      </div>
    </div>
  );
}
