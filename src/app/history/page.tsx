import type { Metadata } from 'next';
import { PageHeader } from '@/components/layout/PageHeader';
import { Timeline } from '@/components/history/Timeline';
import { ERAS } from '@/data/history';

export const metadata: Metadata = {
  alternates: { canonical: '/history' },
  title: 'History of Warfare: Timeline from Ancient to Modern',
  description: 'A documentary timeline from ancient warfare to modern military technology — dated events, clearly separated from interpretation.',
};

export default function HistoryPage() {
  return (
    <>
      <PageHeader
        kicker="History of warfare"
        title="Three thousand"
        italic="years"
        intro="Eight eras, from the chariots of Kadesh to the drones of today. Dated events are kept separate from interpretation, which is always labelled."
        image="normandy"
        imageAlt="US troops wading ashore at Omaha Beach, 6 June 1944"
        plate="Plate 044 — “Into the Jaws of Death”, Normandy, 6 June 1944"
      />
      <div className="paper">
        <div className="wrap grid gap-6 py-14 md:grid-cols-12">
          <p className="mono text-[#5b5f57] md:col-span-3">How to read this timeline</p>
          <div className="grid gap-6 sm:grid-cols-2 md:col-span-9">
            <p className="flex gap-3 text-[15px] text-[#2c302a]">
              <span className="mt-1.5 inline-block h-2 w-2 shrink-0 bg-moss" aria-hidden="true" />
              <span><strong>Documented events</strong> are dated facts drawn from standard reference works, each era cited in full.</span>
            </p>
            <p className="flex gap-3 text-[15px] text-[#2c302a]">
              <span className="mt-1.5 inline-block h-2 w-2 shrink-0 bg-alert" aria-hidden="true" />
              <span><strong>Interpretation</strong> boxes contain editorial analysis — reasonable readings of the evidence that historians may dispute.</span>
            </p>
          </div>
        </div>
        <Timeline eras={ERAS} />
      </div>
    </>
  );
}
