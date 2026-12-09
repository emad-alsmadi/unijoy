/**
 * Transactional notifications (bilingual: Arabic first, then English).
 *
 * Every function is fire-and-forget: it loads what it needs, queues the email
 * through the mailer and never throws into the caller.
 */
const Event = require('../models/Event');
const User = require('../models/User');
const { sendMail } = require('./mailer');
const logger = require('../utils/loggers/winston');

const FRONTEND = () =>
  process.env.FRONTEND_BASE_URL || process.env.FRONTEND_ORIGIN || 'http://localhost:3000';
const TIMEZONE = () => process.env.APP_TIMEZONE || 'Asia/Amman';

const escapeHtml = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const formatDate = (date, locale) => {
  try {
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone: TIMEZONE(),
    }).format(new Date(date));
  } catch {
    return new Date(date).toISOString();
  }
};

/**
 * Build a bilingual message. `ar` / `en`: { title, lines: string[] (already HTML-safe) }.
 */
function render({ ar, en, cta }) {
  const block = (lang, dir, content) => `
    <div dir="${dir}" lang="${lang}" style="font-family:Tahoma,Arial,sans-serif;line-height:1.7;color:#1f2937">
      <h2 style="color:#4c1d95;margin:0 0 8px">${content.title}</h2>
      ${content.lines.map((l) => `<p style="margin:4px 0">${l}</p>`).join('')}
      ${cta ? `<p style="margin:16px 0"><a href="${cta.href}" style="background:#6d28d9;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">${dir === 'rtl' ? cta.ar : cta.en}</a></p>` : ''}
    </div>`;
  const html = `${block('ar', 'rtl', ar)}<hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0">${block('en', 'ltr', en)}`;
  const strip = (s) => s.replace(/<[^>]+>/g, '');
  const text = [ar.title, ...ar.lines.map(strip), '', en.title, ...en.lines.map(strip), cta ? `\n${cta.href}` : '']
    .join('\n');
  return { html, text };
}

const safe = (fn) => (...args) =>
  Promise.resolve()
    .then(() => fn(...args))
    .catch((err) => logger.error(`Notification failed: ${err.stack || err.message}`));

const eventWhen = (event) => ({
  ar: formatDate(event.startDate, 'ar'),
  en: formatDate(event.startDate, 'en'),
});

/** Host account approved / rejected by an admin. */
const hostStatusChanged = safe(async (userId, status) => {
  if (!['approved', 'rejected'].includes(status)) return;
  const user = await User.findById(userId).select('name email');
  if (!user) return;
  const name = escapeHtml(user.name);
  const approved = status === 'approved';
  const { html, text } = render({
    ar: {
      title: approved ? 'تم اعتماد حسابك كمستضيف' : 'لم يتم اعتماد حساب المستضيف',
      lines: [
        `مرحباً ${name}،`,
        approved
          ? 'تمت الموافقة على حسابك. يمكنك الآن تسجيل الدخول وإنشاء الفعاليات.'
          : 'نأسف، لم تتم الموافقة على طلبك كمستضيف. يمكنك التواصل معنا لمزيد من التفاصيل.',
      ],
    },
    en: {
      title: approved ? 'Your host account is approved' : 'Your host request was not approved',
      lines: [
        `Hi ${name},`,
        approved
          ? 'Your account has been approved. You can now sign in and create events.'
          : 'Unfortunately your host request was not approved. Contact us for more details.',
      ],
    },
    cta: approved ? { href: `${FRONTEND()}/auth/login`, ar: 'تسجيل الدخول', en: 'Sign in' } : null,
  });
  await sendMail({
    to: user.email,
    subject: approved ? 'UniJoy: host account approved' : 'UniJoy: host request update',
    html,
    text,
  });
});

/** Event approved / rejected by an admin -> tell the host. */
const eventStatusChanged = safe(async (eventId, status) => {
  if (!['approved', 'rejected'].includes(status)) return;
  const event = await Event.findById(eventId).populate('host', 'name email');
  if (!event || !event.host) return;
  const title = escapeHtml(event.title);
  const approved = status === 'approved';
  const { html, text } = render({
    ar: {
      title: approved ? 'تم اعتماد فعاليتك' : 'لم يتم اعتماد فعاليتك',
      lines: [
        `الفعالية: <strong>${title}</strong>`,
        approved ? 'أصبحت فعاليتك ظاهرة للجميع ويمكن التسجيل فيها.' : 'راجع تفاصيل الفعالية وعدّلها ثم أعد إرسالها.',
      ],
    },
    en: {
      title: approved ? 'Your event is approved' : 'Your event was not approved',
      lines: [
        `Event: <strong>${title}</strong>`,
        approved ? 'It is now public and open for registration.' : 'Review the event details, edit it and submit again.',
      ],
    },
    cta: { href: `${FRONTEND()}/host/events/${event._id}`, ar: 'عرض الفعالية', en: 'View event' },
  });
  await sendMail({
    to: event.host.email,
    subject: approved ? `UniJoy: "${event.title}" is approved` : `UniJoy: "${event.title}" needs changes`,
    html,
    text,
  });
});

/** Registration confirmed (free, paid or promoted from the waitlist), with the ticket code. */
const registrationConfirmed = safe(async (userId, eventId, { ticketCode, fromWaitlist = false } = {}) => {
  const [user, event] = await Promise.all([
    User.findById(userId).select('name email'),
    Event.findById(eventId).select('title startDate location time'),
  ]);
  if (!user || !event) return;
  const when = eventWhen(event);
  const title = escapeHtml(event.title);
  const location = escapeHtml(event.location);
  const code = ticketCode ? `<strong style="font-family:monospace;font-size:18px;letter-spacing:2px">${escapeHtml(ticketCode)}</strong>` : '';
  const { html, text } = render({
    ar: {
      title: fromWaitlist ? 'تم تأكيد مقعدك من قائمة الانتظار' : 'تم تأكيد تسجيلك',
      lines: [
        `مرحباً ${escapeHtml(user.name)}، أنت مسجّل في <strong>${title}</strong>.`,
        `الموعد: ${escapeHtml(when.ar)}`,
        `المكان: ${location}`,
        ...(code ? [`رمز التذكرة: ${code}`, 'اعرض التذكرة (رمز QR) من صفحة الفعالية عند الدخول.'] : []),
      ],
    },
    en: {
      title: fromWaitlist ? 'A seat opened up: you are in' : 'Your registration is confirmed',
      lines: [
        `Hi ${escapeHtml(user.name)}, you are registered for <strong>${title}</strong>.`,
        `When: ${escapeHtml(when.en)}`,
        `Where: ${location}`,
        ...(code ? [`Ticket code: ${code}`, 'Show your ticket (QR code) from the event page at the entrance.'] : []),
      ],
    },
    cta: { href: `${FRONTEND()}/user/events/${event._id}`, ar: 'عرض التذكرة', en: 'View ticket' },
  });
  await sendMail({ to: user.email, subject: `UniJoy: you're registered for "${event.title}"`, html, text });
});

/** A seat opened on a PAID event: invite the next person on the waitlist to book it. */
const waitlistSeatAvailable = safe(async (userId, eventId) => {
  const [user, event] = await Promise.all([
    User.findById(userId).select('name email'),
    Event.findById(eventId).select('title startDate'),
  ]);
  if (!user || !event) return;
  const title = escapeHtml(event.title);
  const { html, text } = render({
    ar: {
      title: 'توفّر مقعد في فعالية كنت تنتظرها',
      lines: [`توفّر مقعد في <strong>${title}</strong>.`, 'المقاعد تُحجز لمن يسجّل أولاً، فسارع بالحجز.'],
    },
    en: {
      title: 'A seat is available',
      lines: [`A seat opened up in <strong>${title}</strong>.`, 'Seats go to whoever books first, so book now.'],
    },
    cta: { href: `${FRONTEND()}/events/${event._id}`, ar: 'احجز الآن', en: 'Book now' },
  });
  await sendMail({ to: user.email, subject: `UniJoy: a seat opened in "${event.title}"`, html, text });
});

/** Event deleted / cancelled -> tell every registered attendee. */
const eventCancelled = safe(async ({ title, startDate }, users, { refunded = false } = {}) => {
  const safeTitle = escapeHtml(title);
  const when = eventWhen({ startDate });
  await Promise.all(
    users.map((user) => {
      const { html, text } = render({
        ar: {
          title: 'تم إلغاء فعالية مسجّل فيها',
          lines: [
            `نأسف، تم إلغاء <strong>${safeTitle}</strong> (${escapeHtml(when.ar)}).`,
            ...(refunded ? ['سيتم استرداد المبلغ المدفوع إلى وسيلة الدفع الأصلية.'] : []),
          ],
        },
        en: {
          title: 'An event you registered for was cancelled',
          lines: [
            `We're sorry, <strong>${safeTitle}</strong> (${escapeHtml(when.en)}) has been cancelled.`,
            ...(refunded ? ['Your payment will be refunded to the original payment method.'] : []),
          ],
        },
      });
      return sendMail({ to: user.email, subject: `UniJoy: "${title}" was cancelled`, html, text });
    })
  );
});

/** Reminder shortly before the event starts. */
const eventReminder = safe(async (user, event) => {
  const when = eventWhen(event);
  const title = escapeHtml(event.title);
  const { html, text } = render({
    ar: {
      title: 'تذكير: فعاليتك قريبة',
      lines: [`<strong>${title}</strong>`, `الموعد: ${escapeHtml(when.ar)}`, `المكان: ${escapeHtml(event.location)}`],
    },
    en: {
      title: 'Reminder: your event is coming up',
      lines: [`<strong>${title}</strong>`, `When: ${escapeHtml(when.en)}`, `Where: ${escapeHtml(event.location)}`],
    },
    cta: { href: `${FRONTEND()}/user/events/${event._id}`, ar: 'عرض التذكرة', en: 'View ticket' },
  });
  await sendMail({ to: user.email, subject: `UniJoy reminder: "${event.title}"`, html, text });
});

/** Security notice after a password change (lets the owner react if it wasn't them). */
const passwordChanged = safe(async ({ name, email }) => {
  const { html, text } = render({
    ar: {
      title: 'تم تغيير كلمة المرور',
      lines: [
        `مرحباً ${escapeHtml(name)}، تم تغيير كلمة مرور حسابك وتسجيل الخروج من الأجهزة الأخرى.`,
        'إن لم تكن أنت من قام بذلك، أعد تعيين كلمة المرور فوراً.',
      ],
    },
    en: {
      title: 'Your password was changed',
      lines: [
        `Hi ${escapeHtml(name)}, your account password was changed and your other devices were signed out.`,
        'If this was not you, reset your password right away.',
      ],
    },
    cta: { href: `${FRONTEND()}/auth/reset-password`, ar: 'إعادة تعيين كلمة المرور', en: 'Reset password' },
  });
  await sendMail({ to: email, subject: 'UniJoy: your password was changed', html, text });
});

/** Confirmation that the account (and its personal data) was deleted. */
const accountDeleted = safe(async ({ name, email }) => {
  const { html, text } = render({
    ar: {
      title: 'تم حذف حسابك',
      lines: [`مرحباً ${escapeHtml(name)}، تم حذف حسابك في UniJoy وبياناتك الشخصية بناءً على طلبك.`],
    },
    en: {
      title: 'Your account was deleted',
      lines: [`Hi ${escapeHtml(name)}, your UniJoy account and personal data were deleted as you requested.`],
    },
  });
  await sendMail({ to: email, subject: 'UniJoy: your account was deleted', html, text });
});

/** "Confirm your email" with the one-time verification link (valid 24 hours). */
const emailVerification = safe(async ({ name, email }, link) => {
  const { html, text } = render({
    ar: {
      title: 'أكّد بريدك الإلكتروني',
      lines: [
        `مرحباً ${escapeHtml(name)}، شكراً لتسجيلك في UniJoy.`,
        'اضغط على الزر لتأكيد بريدك الإلكتروني. الرابط صالح لمدة 24 ساعة.',
        'إن لم تنشئ حساباً، تجاهل هذه الرسالة.',
      ],
    },
    en: {
      title: 'Confirm your email address',
      lines: [
        `Hi ${escapeHtml(name)}, thanks for signing up to UniJoy.`,
        'Use the button to confirm your email address. The link is valid for 24 hours.',
        'If you did not create an account, ignore this email.',
      ],
    },
    cta: { href: link, ar: 'تأكيد البريد الإلكتروني', en: 'Confirm email' },
  });
  await sendMail({ to: email, subject: 'UniJoy: confirm your email address', html, text });
});

module.exports = {
  emailVerification,
  hostStatusChanged,
  eventStatusChanged,
  registrationConfirmed,
  waitlistSeatAvailable,
  eventCancelled,
  eventReminder,
  passwordChanged,
  accountDeleted,
  escapeHtml,
};
