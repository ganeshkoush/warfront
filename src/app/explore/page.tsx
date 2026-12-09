import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExploreClient } from '@/components/explore/ExploreClient';

export const metadata: Metadata = {
  alternates: { canonical: '/explore' },
  title: 'Explore',
  description: 'Search every aircraft, vessel, system, historical event, country and explainer on WARFRONT — and revisit what you saved.',
};

export default function ExplorePage() {
  return (
    <div className="min-h-screen bg-ink-0 pb-24">
      <header className="wrap pb-8 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-signal">Explore the archive</p>
        <h1 className="display mt-4 text-[clamp(64px,10vw,180px)]">Explore</h1>
      </header>
      <div className="wrap">
        <Suspense fallback={<p className="mono-sm text-steel">Loading archive…</p>}>
          <ExploreClient />
        </Suspense>
      </div>
    </div>
  );
}
