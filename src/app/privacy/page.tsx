import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'WARFRONT collects no personal data. Saved items stay in your browser.',
};

export default function PrivacyPage() {
  return (
    <div className="paper pb-24">
      <header className="wrap pb-10 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-[#5b5f57]">Privacy</p>
        <h1 className="display mt-4 text-[clamp(56px,9vw,150px)]">Nothing to collect</h1>
      </header>
      <div className="wrap">
        <div className="prose-wf max-w-3xl text-[18px] text-[#1e221d]">
          <p className="dropcap">WARFRONT does not use accounts, analytics, advertising or tracking cookies, and has no forms that send data anywhere.</p>
          <h2>Saved items</h2>
          <p>
            When you save an aircraft, article or country, its identifier is stored in your browser’s <em>localStorage</em> under the key <code>warfront:bookmarks:v1</code>. It never leaves your device. You can clear it from Explore → Saved, or by clearing site data in your browser.
          </p>
          <h2>Third-party requests</h2>
          <ul>
            <li>None. Photographs are downloaded from Wikimedia Commons at build time and served from this site; fonts are self-hosted by the framework. Your browser makes no requests to third parties while you read.</li>
            <li>Outbound links (sources, Commons pages) only contact those sites if you follow them.</li>
          </ul>
          <h2>Data on this site</h2>
          <p>Country statistics are public, aggregate, national-level figures. WARFRONT publishes no information about individuals.</p>
        </div>
      </div>
    </div>
  );
}
