'use client';

import type { InputHTMLAttributes, ReactNode } from 'react';

/** Labelled text field in the paper style used by the account pages. */
export function Field({ label, hint, ...input }: { label: string; hint?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="mono-sm text-[#5b5f57]">{label}</span>
      <input
        {...input}
        className="mt-1.5 block w-full border border-[#1e221d]/40 bg-[#fbf9f4] px-3.5 py-3 text-[16px] text-[#1e221d] outline-none transition-colors focus:border-[#1e221d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e221d]"
      />
      {hint && <span className="mono-sm mt-1 block text-[#61655c]">{hint}</span>}
    </label>
  );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full border border-[#1e221d] bg-[#1e221d] px-5 py-3.5 text-[16px] text-[#f4f1ea] transition-colors hover:bg-transparent hover:text-[#1e221d] disabled:opacity-60"
    >
      {busy ? 'Please wait…' : children}
    </button>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  const color = tone === 'error' ? 'border-[var(--alert)] text-[var(--alert)]' : tone === 'success' ? 'border-[#2f6b3a] text-[#2f6b3a]' : 'border-[#1e221d]/30 text-[#3e423b]';
  return (
    <p role={tone === 'error' ? 'alert' : 'status'} className={`border-l-2 py-1 pl-3 text-[15px] leading-relaxed ${color}`}>
      {children}
    </p>
  );
}

/** Friendlier wording for the most common Supabase Auth errors. */
export function authMessage(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Email or password is incorrect.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first — check your inbox for the link we sent.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a few minutes and try again.';
  if (m.includes('password should be') || m.includes('weak')) return 'Please choose a stronger password (at least 8 characters, mixing letters and numbers).';
  if (m.includes('already registered')) return 'An account with this email already exists. Try signing in instead.';
  return message;
}
