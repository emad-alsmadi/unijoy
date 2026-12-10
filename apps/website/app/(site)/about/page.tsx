import type { Metadata } from 'next';
import About from '@/components/layout/About';

export const metadata: Metadata = {
  title: 'About',
  description: 'UniJoy is the events platform for university life at Yarmouk Private University and beyond.',
};

// Rendered on the server too (it was client-only before), so search engines see the content.
const AboutPage = () => <About />;

export default AboutPage;
