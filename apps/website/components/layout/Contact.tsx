'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';

import { useToast } from '@/hooks/use-toast';
import { useI18n } from '@/context/I18nContext';
import ContactInfo from '../ui/ContactInfo';

const fadeIn = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, ease: 'easeOut' as const },
};

const Contact = () => {
  const { toast } = useToast();
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    subject: '',
    date: '',
    message: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      const next = { ...errors };
      delete next[e.target.name];
      setErrors(next);
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!formData.fullName.trim()) next.fullName = t('contact.error_fullName', 'The name is required');
    if (!formData.phone.trim()) next.phone = t('contact.error_phone', 'The phone is required');
    if (!formData.subject.trim()) next.subject = t('contact.error_subject', 'The subject is required');
    if (!formData.date.trim()) next.date = t('contact.error_date', 'The date is required');
    if (!formData.message.trim()) next.message = t('contact.error_message', 'The message is required');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast({
        title: t('contact.title', 'Contact'),
        description: t('contact.description', 'Please fill in the required fields'),
        variant: 'destructive',
      });
      return;
    }

    try {
      setSubmitting(true);
      await new Promise((r) => setTimeout(r, 800));
      toast({ title: t('contact.sent', 'Message sent'), description: t('contact.thankYou', 'Thank you for contacting us') });
      setFormData({
        fullName: '',
        phone: '',
        subject: '',
        date: '',
        message: '',
      });
    } catch (err) {
      toast({
        title: t('api.toast.error', 'Error'),
        description: t('api.toast.tryAgain', 'Try again'),
        variant: 'destructive',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className='min-h-screen bg-gradient-to-b from-amber-50 dark:from-amber-500/10 via-orange-50 dark:via-orange-500/10 to-rose-50 dark:to-rose-500/10 py-12 px-4'>
      <div className='max-w-6xl mx-auto'>
        <motion.div
          className='grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch'
          initial='initial'
          animate='animate'
          variants={{}}
        >
          {/* Info panel with illustration and map */}
          <motion.aside
            {...fadeIn}
            className='relative overflow-hidden rounded-2xl bg-card/70 backdrop-blur border border-amber-100 dark:border-amber-500/30 shadow-sm'
          >
            <div className='p-6 space-y-6'>
              <div className='flex items-center gap-3'>
                <span className='inline-flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300'>
                  💬
                </span>
                <h2 className='text-xl font-semibold text-amber-900 dark:text-amber-300'>
                  {t('contact.gladToHear', "We'd love to hear from you")}
                </h2>
              </div>

              <p className='text-amber-800/80 dark:text-amber-300 leading-relaxed'>
                {t('contact.description', "We're here to help. Send us your details and we'll get back to you soon.")}
              </p>

              <img
                src='https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?q=80&w=1200&auto=format&fit=crop'
                alt={t('contact.teamImageAlt', 'Friendly team')}
                className='w-full h-40 md:h-48 object-cover rounded-xl shadow-sm'
                loading='lazy'
              />

              <div className='space-y-3'>
                <ContactInfo />
              </div>
            </div>
            <div className='h-56 md:h-64'>
              <iframe
                title={t('contactInfo.location', 'Location')}
                src='https://maps.google.com/maps?q=splash%20n%20party&t=&z=13&ie=UTF8&iwloc=&output=embed'
                className='w-full h-full rounded-b-2xl border-t'
                allowFullScreen
                loading='lazy'
              ></iframe>
            </div>
          </motion.aside>

          {/* Form card */}
          <motion.section
            {...fadeIn}
            transition={{ ...fadeIn.transition, delay: 0.05 }}
            className='rounded-2xl bg-card/80 backdrop-blur border border-amber-100 dark:border-amber-500/30 shadow-sm p-6 md:p-8'
          >
            <form
              className='space-y-6'
              onSubmit={handleSubmit}
              noValidate
            >
              <div className='text-center md:text-end'>
                <h1 className='text-2xl md:text-3xl font-bold text-amber-900 dark:text-amber-300'>
                  {t('contact.title', 'Stay In Touch')}
                </h1>
                <p className='text-amber-800/70 dark:text-amber-300 mt-2'>
                  {t('contact.subtitle', 'We love hearing your suggestions and questions')}
                </p>
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-5'>
                <div>
                  <label
                    htmlFor='fullName'
                    className='block text-sm font-medium text-amber-900 dark:text-amber-300 mb-2'
                  >
                    {t('contact.fullName', 'Full Name')}
                  </label>
                  <input
                    id='fullName'
                    type='text'
                    name='fullName'
                    value={formData.fullName}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 rounded-xl border transition-all bg-card/70 focus:bg-card outline-none focus:ring-4 focus:ring-amber-200 dark:focus:ring-amber-500/30 focus:border-amber-400 ${
                      errors.fullName ? 'border-rose-300 dark:border-rose-500/30' : 'border-amber-200 dark:border-amber-500/30'
                    }`}
                    placeholder={t('contact.fullNamePlaceholder', 'Mohammed Ahmed')}
                    aria-invalid={!!errors.fullName}
                    aria-describedby='fullName-error'
                    required
                  />
                  {errors.fullName && (
                    <p
                      id='fullName-error'
                      className='mt-1 text-sm text-rose-600 dark:text-rose-400'
                    >
                      {errors.fullName}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor='phone'
                    className='block text-sm font-medium text-amber-900 dark:text-amber-300 mb-2'
                  >
                    {t('contact.phone', 'Phone')}
                  </label>
                  <input
                    id='phone'
                    type='tel'
                    name='phone'
                    value={formData.phone}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 rounded-xl border transition-all bg-card/70 focus:bg-card outline-none focus:ring-4 focus:ring-amber-200 dark:focus:ring-amber-500/30 focus:border-amber-400 ${
                      errors.phone ? 'border-rose-300 dark:border-rose-500/30' : 'border-amber-200 dark:border-amber-500/30'
                    }`}
                    placeholder={t('contact.phonePlaceholder', '05xxxxxxxx')}
                    aria-invalid={!!errors.phone}
                    aria-describedby='phone-error'
                    required
                  />
                  {errors.phone && (
                    <p
                      id='phone-error'
                      className='mt-1 text-sm text-rose-600 dark:text-rose-400'
                    >
                      {errors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-5'>
                <div>
                  <label
                    htmlFor='subject'
                    className='block text-sm font-medium text-amber-900 dark:text-amber-300 mb-2'
                  >
                    {t('contact.subject', 'Subject')}
                  </label>
                  <input
                    id='subject'
                    type='text'
                    name='subject'
                    value={formData.subject}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 rounded-xl border transition-all bg-card/70 focus:bg-card outline-none focus:ring-4 focus:ring-amber-200 dark:focus:ring-amber-500/30 focus:border-amber-400 ${
                      errors.subject ? 'border-rose-300 dark:border-rose-500/30' : 'border-amber-200 dark:border-amber-500/30'
                    }`}
                    placeholder={t('contact.subjectPlaceholder', 'Message Title')}
                    aria-invalid={!!errors.subject}
                    aria-describedby='subject-error'
                    required
                  />
                  {errors.subject && (
                    <p
                      id='subject-error'
                      className='mt-1 text-sm text-rose-600 dark:text-rose-400'
                    >
                      {errors.subject}
                    </p>
                  )}
                </div>
                <div>
                  <label
                    htmlFor='date'
                    className='block text-sm font-medium text-amber-900 dark:text-amber-300 mb-2'
                  >
                    {t('contact.date', 'Date')}
                  </label>
                  <input
                    id='date'
                    type='date'
                    name='date'
                    value={formData.date}
                    onChange={handleChange}
                    className={`w-full px-4 py-3 rounded-xl border transition-all bg-card/70 focus:bg-card outline-none focus:ring-4 focus:ring-amber-200 dark:focus:ring-amber-500/30 focus:border-amber-400 ${
                      errors.date ? 'border-rose-300 dark:border-rose-500/30' : 'border-amber-200 dark:border-amber-500/30'
                    }`}
                    aria-invalid={!!errors.date}
                    aria-describedby='date-error'
                    required
                  />
                  {errors.date && (
                    <p
                      id='date-error'
                      className='mt-1 text-sm text-rose-600 dark:text-rose-400'
                    >
                      {errors.date}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor='message'
                  className='block text-sm font-medium text-amber-900 dark:text-amber-300 mb-2'
                >
                  {t('contact.message', 'Message')}
                </label>
                <textarea
                  id='message'
                  name='message'
                  rows={5}
                  value={formData.message}
                  onChange={handleChange}
                  className={`w-full px-4 py-3 rounded-xl border transition-all bg-card/70 focus:bg-card outline-none focus:ring-4 focus:ring-amber-200 dark:focus:ring-amber-500/30 focus:border-amber-400 ${
                    errors.message ? 'border-rose-300 dark:border-rose-500/30' : 'border-amber-200 dark:border-amber-500/30'
                  }`}
                  placeholder={t('contact.messagePlaceholder', 'Write your message here')}
                  aria-invalid={!!errors.message}
                  aria-describedby='message-error'
                  required
                />
                {errors.message && (
                  <p
                    id='message-error'
                    className='mt-1 text-sm text-rose-600 dark:text-rose-400'
                  >
                    {errors.message}
                  </p>
                )}
              </div>

              <div className='flex items-center justify-center md:justify-end'>
                <motion.button
                  type='submit'
                  className='inline-flex items-center justify-center gap-2 bg-amber-600 text-white px-6 py-3 rounded-xl shadow-sm hover:bg-amber-700 active:bg-amber-800 transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-200 dark:focus-visible:ring-amber-500/30 disabled:opacity-60 disabled:cursor-not-allowed'
                  whileTap={{ scale: 0.98 }}
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className='inline-flex items-center gap-2'>
                      <svg
                        className='h-4 w-4 animate-spin'
                        viewBox='0 0 24 24'
                        fill='none'
                        xmlns='http://www.w3.org/2000/svg'
                      >
                        <circle
                          className='opacity-25'
                          cx='12'
                          cy='12'
                          r='10'
                          stroke='currentColor'
                          strokeWidth='4'
                        ></circle>
                        <path
                          className='opacity-75'
                          fill='currentColor'
                          d='M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z'
                        ></path>
                      </svg>
                      {t('api.toast.sending', 'Sending...')}
                    </span>
                  ) : (
                    <span>{t('contact.submit', 'Submit')}</span>
                  )}
                </motion.button>
              </div>
            </form>
          </motion.section>
        </motion.div>
      </div>
    </div>
  );
};

export default Contact;
