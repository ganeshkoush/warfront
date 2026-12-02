import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountPanel } from '@/components/account/AccountPanel';

export const metadata: Metadata = {
  title: 'Your account',
  description: 'Your WARFRONT account: sync status, download your data, sign out or delete the account.',
  robots: { index: false },
};

/** The shell is static; the panel reads the session in the browser. */
export default function AccountPage() {
  return (
    <div className="paper min-h-svh pb-24">
      <header className="wrap pb-8 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-[#5b5f57]">Account</p>
        <h1 className="display mt-4 text-[clamp(56px,9vw,150px)]">Your account</h1>
      </header>
      <div className="wrap">
        <Suspense fallback={<p className="mono-sm text-[#61655c]">Loading…</p>}>
          <AccountPanel />
        </Suspense>
      </div>
    </div>
  );
}
