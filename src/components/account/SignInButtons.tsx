'use client';

import { useEffect, useState } from 'react';
import { callbackUrl, githubEnabled, getSupabase } from '@/lib/supabase/client';

function GitHubIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

/** "Continue with GitHub" — shown only when GitHub is switched on in the Supabase project. */
export function SignInButtons() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void githubEnabled().then((on) => live && setEnabled(on));
    return () => {
      live = false;
    };
  }, []);

  if (!enabled) return null;
  const go = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await (await getSupabase()).auth.signInWithOAuth({ provider: 'github', options: { redirectTo: callbackUrl('/account') } });
    if (err) {
      setError(err.message);
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={go}
        disabled={busy}
        className="flex items-center justify-center gap-3 border border-[#1e221d] bg-[#f4f1ea] px-5 py-3.5 text-[16px] text-[#1e221d] transition-colors hover:bg-[#1e221d] hover:text-[#f4f1ea] disabled:opacity-60"
      >
        <GitHubIcon />
        {busy ? 'Redirecting…' : 'Continue with GitHub'}
      </button>
      {error && (
        <p role="alert" className="mono-sm text-[var(--alert)]">
          {error}
        </p>
      )}
      <div className="mono-sm my-2 flex items-center gap-3 text-[#61655c]" aria-hidden="true">
        <span className="h-px flex-1 bg-[#1e221d]/20" /> or <span className="h-px flex-1 bg-[#1e221d]/20" />
      </div>
    </div>
  );
}
