import { SITE_URL } from '@/lib/site';
import type { Metadata, Viewport } from 'next';
import { Instrument_Serif, Inter_Tight, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';
import { Nav } from '@/components/layout/Nav';
import { Footer } from '@/components/layout/Footer';
import { BookmarkProvider } from '@/lib/bookmarks';
import { AccountSync } from '@/lib/sync';
import { ExperienceProvider } from '@/lib/experience/Experience';
import { Cursor } from '@/components/experience/Cursor';
import { LaunchOverlay } from '@/components/experience/LaunchOverlay';
import { Toaster } from '@/components/experience/Toaster';
import { SmoothScroll, ScrollProgress, Interactions, MotionBoundary } from '@/components/experience/Motion';
import 'lenis/dist/lenis.css';

const display = Instrument_Serif({ subsets: ['latin'], weight: '400', style: ['normal', 'italic'], variable: '--font-instrument', display: 'swap' });
const sans = Inter_Tight({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: 'WARFRONT', type: 'website', locale: 'en_GB' },
  title: { default: 'WARFRONT — Interactive Military Atlas: 197 Countries, Technology & History', template: '%s · WARFRONT' },
  description:
    'An interactive, educational atlas of the world’s armed forces, military technology and military history — every country, every figure sourced.',
};

export const viewport: Viewport = { themeColor: '#080b09' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: settings.ts adds data-motion to <html> before React hydrates.
    <html lang="en-GB" className={`${display.variable} ${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <ExperienceProvider>
          <BookmarkProvider>
            <SmoothScroll />
            <ScrollProgress />
            <Interactions />
            <Nav />
            <main id="main">
              <MotionBoundary>{children}</MotionBoundary>
            </main>
            <Footer />
            <LaunchOverlay />
            <Toaster />
            <Cursor />
            <AccountSync />
          </BookmarkProvider>
        </ExperienceProvider>
      </body>
    </html>
  );
}
