import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHeader } from '@/components/layout/PageHeader';

export const metadata: Metadata = {
  alternates: { canonical: '/about' },
  title: 'About',
  description: 'What WARFRONT is, what it is not, and how to report a correction.',
};

const PRINCIPLES = [
  { t: 'Public sources only', d: 'Every figure, date and specification comes from a published, citable source. Nothing is non-public, leaked or real-time.' },
  { t: 'Estimates are labelled', d: 'Where official figures do not exist, we say so. Estimates carry a red label; gaps are shown as gaps.' },
  { t: 'Fact ≠ interpretation', d: 'Dated events and documented specifications are kept visually separate from editorial analysis.' },
  { t: 'Education, not operations', d: 'WARFRONT contains no targeting, deployment, basing or tactical information, and offers no operational guidance.' },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        kicker="About WARFRONT"
        title="A field guide"
        italic="to modern warfare"
        intro="WARFRONT is an independent, educational digital publication about the technology, history and evolution of armed conflict."
        image="enigma"
        imageAlt="An Enigma cipher machine in the Museo Nazionale della Scienza e della Tecnologia, Milan"
        plate="Plate 007 — Enigma machine"
        short
      />
      <section className="bg-ink-0 py-[clamp(64px,9vw,128px)]">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="prose-wf text-[18px] leading-relaxed text-sand lg:col-span-7">
            <p className="dropcap text-paper">
              Most writing about military technology falls into one of two traps: breathless enthusiasm for hardware, or abstraction so dense it loses the reader. WARFRONT tries to do something else — to explain how and why the means of war have changed, with the care of a documentary and the rigour of a reference work.
            </p>
            <p>
              The site is organised into four technology domains (air, naval, land and defence systems), a global data map built from SIPRI and IISS figures published by the World Bank, a historical timeline spanning three thousand years, and a library of sourced explainers.
            </p>
            <p>
              Photographs come from Wikimedia Commons — predominantly public-domain images produced by US and UK armed forces, with other images used under their Creative Commons licences. Every plate is credited and links to its source.
            </p>
          </div>
          <ol className="lg:col-span-4 lg:col-start-9">
            {PRINCIPLES.map((p, i) => (
              <li key={p.t} className="border-t border-[var(--line)] py-6">
                <p className="mono-sm text-signal">{String(i + 1).padStart(2, '0')}</p>
                <h2 className="mt-2 font-display text-[30px] leading-none">{p.t}</h2>
                <p className="mt-3 text-[15px] leading-relaxed text-sand">{p.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="contact" className="paper scroll-mt-24 py-[clamp(64px,9vw,128px)]" aria-labelledby="contact-h">
        <div className="wrap grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="mono text-[#5b5f57]">Contact & corrections</p>
            <h2 id="contact-h" className="display mt-3 text-[clamp(44px,5vw,88px)]">Found an error?</h2>
          </div>
          <div className="prose-wf text-[17px] text-[#2c302a] md:col-span-6 md:col-start-7">
            <p>
              Accuracy matters more to WARFRONT than anything else. If you believe a figure, date or description is wrong, please check it against the source linked beside it — every entry carries one.
            </p>
            <p>
              This build of WARFRONT is a static educational prototype: it does not collect messages, run accounts or store personal data, so there is deliberately no contact form here. To propose a correction, reference the page, the statement and a citable source through the channel of whoever is publishing this site.
            </p>
            <p>
              See <Link href="/data-sources" className="link-u font-medium">Data sources & methodology</Link> and <Link href="/privacy" className="link-u font-medium">Privacy</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
