import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy',
  description: 'What WARFRONT stores: nothing unless you choose to sign in. Accounts are optional and can be downloaded or deleted at any time.',
};

export default function PrivacyPage() {
  return (
    <div className="paper pb-24">
      <header className="wrap pb-10 pt-[calc(var(--nav-h)+64px)]">
        <p className="mono text-[#5b5f57]">Privacy</p>
        <h1 className="display mt-4 text-[clamp(56px,9vw,150px)]">Only what you choose</h1>
      </header>
      <div className="wrap">
        <div className="prose-wf max-w-3xl text-[18px] text-[#1e221d]">
          <p className="dropcap">
            WARFRONT uses no analytics, advertising or tracking cookies. Reading the site needs no account. If you choose to sign in, we store the small
            amount of data described below, and nothing else.
          </p>
          <h2>Saved items and progress (signed out)</h2>
          <p>
            When you save an aircraft, article or country, its identifier is stored in your browser’s <em>localStorage</em> under the key <code>warfront:bookmarks:v1</code>; Field Log progress and badges are stored the same way under <code>warfront:progress:v1</code>. While you are signed out they never leave your device. You can clear them from Explore → Saved, or by clearing site data in your browser.
          </p>
          <h2>Accounts (optional)</h2>
          <ul>
            <li>
              <strong>What we receive.</strong> When you sign in with Google or GitHub, the provider sends your name, email address and profile picture. We never see your password, and we ask for no other permissions.
            </li>
            <li>
              <strong>What we store.</strong> That profile, which provider you used, a session record (with the browser’s user agent and IP address, used to keep you signed in and to detect misuse), and your saved items and Field Log progress so they sync across devices.
            </li>
            <li>
              <strong>Cookies.</strong> Signing in sets one essential session cookie (secure, HTTP-only). It expires after 30 days without a visit, or when you sign out.
            </li>
            <li>
              <strong>Your control.</strong> On your account page you can download everything we hold about you as a JSON file, or delete your account, which permanently removes the profile, sign-in links, sessions and synced data.
            </li>
            <li>
              <strong>Sharing.</strong> We do not sell or share account data. It is stored in the site’s own database and used only to run your account.
            </li>
          </ul>
          <h2>Third-party requests</h2>
          <ul>
            <li>None while you read. Photographs are downloaded from Wikimedia Commons at build time and served from this site; fonts are self-hosted by the framework.</li>
            <li>Signing in sends you to Google or GitHub and back. Once signed in, your profile picture is loaded from the provider’s image server.</li>
            <li>Outbound links (sources, Commons pages) only contact those sites if you follow them.</li>
          </ul>
          <h2>Data on this site</h2>
          <p>Country statistics are public, aggregate, national-level figures. WARFRONT publishes no information about individuals.</p>
        </div>
      </div>
    </div>
  );
}
