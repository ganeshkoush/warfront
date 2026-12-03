import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[80svh] items-end bg-ink-0">
      {/* React hoists this into <head>, so the tab doesn't show the home page title on a 404 */}
      <title>Page not found · WARFRONT</title>
      <div className="wrap pb-20 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-signal">Error 404 — No record</p>
        <h1 className="display mt-4 text-[clamp(64px,12vw,220px)]">Off the map</h1>
        <p className="lede mt-6 max-w-xl text-sand">This page is not in the archive. It may have moved, or never existed.</p>
        <div className="mt-8 flex flex-wrap gap-5">
          <Link href="/" className="btn">Return to the front page</Link>
          <Link href="/explore" className="mono-sm link-u self-center text-sand">Search the archive →</Link>
        </div>
      </div>
    </div>
  );
}
