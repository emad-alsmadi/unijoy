import { Toaster } from '@/components/ui/toaster';
import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { I18nProvider } from '@/context/I18nContext';
import Providers from './providers';

// Fonts are self-hosted from app/fonts (SIL Open Font License, see the LICENSE files there),
// so builds never depend on reaching Google Fonts.
// IBM Plex Sans Arabic draws Arabic script; Inter (variable) draws Latin text and digits.
const plexArabic = localFont({
  src: [
    { path: './fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-arabic',
  display: 'swap',
  // These files hold Arabic glyphs only, so Latin text falls through to Inter.
  // No (Arial-based) fallback here, or Latin text would stop at it before reaching Inter.
  adjustFontFallback: false,
  fallback: [],
});
const inter = localFont({
  src: './fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-latin',
  display: 'swap',
  fallback: ['system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
});

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#16121f' },
  ],
};

export const metadata: Metadata = {
  title: {
    default: 'UniJoy — University Events',
    template: '%s | UniJoy',
  },
  description:
    'Discover, host, and manage university events across campuses. Find concerts, workshops, hackathons, and more with UniJoy.',
  keywords: [
    'university events',
    'campus events',
    'event management',
    'student life',
    'Yarmouk University',
    'UniJoy',
  ],
  openGraph: {
    title: 'UniJoy — University Events Platform',
    description:
      'Explore and manage campus events at Yarmouk Private University and beyond.',
    url: 'https://unijoy.com',
    siteName: 'UniJoy',
    images: [
      { url: '/og-image.jpg', width: 1200, height: 630, alt: 'UniJoy Open Graph Image' },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'UniJoy — University Events',
    description: 'Discover and manage campus events with UniJoy.',
    creator: '@unijoy',
    images: ['/twitter-image.jpg'],
  },
  authors: [{ name: 'UniJoy Team' }],
  creator: 'UniJoy',
  publisher: 'UniJoy',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'google-site-verification-code',
    yandex: 'yandex-verification-code',
    yahoo: 'yahoo-site-verification',
    other: {
      me: ['your-email@domain.com'],
    },
  },
  alternates: {
    canonical: 'https://unijoy.com',
    languages: {
      'en-US': 'https://unijoy.com/en-US',
      'ar-SA': 'https://unijoy.com/ar-SA',
    },
  },
  appLinks: {
    ios: {
      url: 'https://unijoy.com/ios',
      app_store_id: 'app_store_id',
    },
    android: {
      package: 'com.unijoy.app',
      app_name: 'UniJoy',
    },
    web: {
      url: 'https://unijoy.com',
      should_fallback: true,
    },
  },
};

const RootLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <html lang='ar' suppressHydrationWarning dir='rtl'>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var l=localStorage.getItem('uni_joy_language');if(l!=='en'&&l!=='ar'){var n=(navigator.languages&&navigator.languages[0]||navigator.language||'').split('-')[0];l=n==='en'?'en':'ar';}document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';if(localStorage.getItem('theme')==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body
        className={`${plexArabic.variable} ${inter.variable} font-sans antialiased scrollbar-thin`}
      >
        {/* Header/footer/sidebar live in the route-group layouts:
            (site) + (auth) -> SiteShell, (dashboard) -> DashboardShell, auth/ -> AuthShell. */}
        <I18nProvider defaultLanguage='ar'>
          <Providers>
            <ThemeProvider>
              <AuthProvider>
                {children}
                <Toaster />
              </AuthProvider>
            </ThemeProvider>
          </Providers>
        </I18nProvider>
      </body>
    </html>
  );
};
export default RootLayout;
