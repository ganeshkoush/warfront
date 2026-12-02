import Link from 'next/link';
import { Suspense, type ReactNode } from 'react';

/** Paper-style shell for the account pages: title on the left, form, then a short privacy note. */
export function AuthPage({ title, intro, children }: { title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <div className="paper min-h-svh pb-24">
      <header className="wrap pb-8 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-[#5b5f57]">Account</p>
        <h1 className="display mt-4 text-[clamp(52px,8.5vw,140px)]">{title}</h1>
      </header>
      <div className="wrap grid gap-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <Suspense fallback={<p className="mono-sm text-[#61655c]">Loading…</p>}>{children}</Suspense>
        </div>
        <div className="prose-wf max-w-xl text-[17px] text-[#1e221d] md:col-span-6 md:col-start-7">
          {intro ?? (
            <p>
              An account is optional. Everything on WARFRONT works without one. Signing in keeps your saved items, Field Log progress and badges in step
              across your devices.
            </p>
          )}
          <p>
            We store only your name, email address and, if you use GitHub, your profile picture. Passwords are handled by our sign-in provider and are
            never visible to us. You can download or delete everything from your account page at any time. See the <Link href="/privacy">privacy notice</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
