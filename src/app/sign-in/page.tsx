import type { Metadata } from 'next';
import Link from 'next/link';
import { PROVIDERS } from '@/lib/auth';
import { SignInButtons } from '@/components/account/SignInButtons';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to WARFRONT with Google or GitHub to keep your saved items and Field Log progress on every device.',
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <div className="paper min-h-svh pb-24">
      <header className="wrap pb-8 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-[#5b5f57]">Account</p>
        <h1 className="display mt-4 text-[clamp(56px,9vw,150px)]">Sign in</h1>
      </header>
      <div className="wrap grid gap-12 md:grid-cols-12">
        <div className="md:col-span-5">
          <SignInButtons google={PROVIDERS.google} github={PROVIDERS.github} />
          {!PROVIDERS.google && !PROVIDERS.github && (
            <p className="mono-sm mt-6 leading-relaxed text-[#61655c]">
              Sign-in is not set up on this copy of the site yet: the Google and GitHub client IDs are missing from the environment.
            </p>
          )}
        </div>
        <div className="prose-wf max-w-xl text-[17px] text-[#1e221d] md:col-span-6 md:col-start-7">
          <p>
            An account is optional. Everything on WARFRONT works without one. Signing in keeps your saved items, Field Log progress and badges in step
            across your devices.
          </p>
          <p>
            We receive only your name, email address and profile picture from Google or GitHub, and never your password. You can download or delete
            everything from your account page at any time. See the <Link href="/privacy">privacy notice</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
