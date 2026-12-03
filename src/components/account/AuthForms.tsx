'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { callbackUrl, getSupabase, SUPABASE_ENABLED, useAccount } from '@/lib/supabase/client';
import { authMessage, Field, Notice, SubmitButton } from './Form';
import { SignInButtons } from './SignInButtons';

const MIN_PASSWORD = 8;

function NotConfigured() {
  return <Notice>Accounts are not set up on this copy of the site yet (the Supabase URL and key are missing from the environment).</Notice>;
}

export function SignInForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { user } = useAccount();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(params.get('error'));

  if (!SUPABASE_ENABLED) return <NotConfigured />;
  if (user) {
    return (
      <Notice tone="success">
        You are signed in as {user.email}. <Link href="/account" className="link-u">Go to your account →</Link>
      </Notice>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await (await getSupabase()).auth.signInWithPassword({ email: email.trim(), password });
    if (err) {
      setError(authMessage(err.message));
      setBusy(false);
      return;
    }
    router.push('/account');
  };

  return (
    <div className="space-y-5">
      <SignInButtons />
      <form onSubmit={submit} className="space-y-4" noValidate={false}>
        <Field label="Email" type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" type="password" name="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <Notice tone="error">{error}</Notice>}
        <SubmitButton busy={busy}>Sign in</SubmitButton>
      </form>
      <p className="mono-sm flex flex-wrap justify-between gap-3 text-[#3e423b]">
        <Link href="/sign-up" className="link-u">Create an account</Link>
        <Link href="/forgot-password" className="link-u">Forgot password?</Link>
      </p>
    </div>
  );
}

export function SignUpForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const router = useRouter();

  if (!SUPABASE_ENABLED) return <NotConfigured />;
  if (sentTo) {
    return (
      <Notice tone="success">
        Almost done. We sent a confirmation link to <strong>{sentTo}</strong>. Open it on this device to activate your account. If nothing arrives within a
        few minutes, check your spam folder.
      </Notice>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`Please use at least ${MIN_PASSWORD} characters for your password.`);
      return;
    }
    setBusy(true);
    setError(null);
    const { data, error: err } = await (await getSupabase()).auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: name.trim() }, emailRedirectTo: callbackUrl('/account') },
    });
    setBusy(false);
    if (err) {
      setError(authMessage(err.message));
      return;
    }
    // With email confirmation on (the default) there is no session yet; without it the user is signed in straight away.
    if (data.session) router.push('/account');
    else setSentTo(email.trim());
  };

  return (
    <div className="space-y-5">
      <SignInButtons />
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" name="name" autoComplete="name" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />
        <Field label="Email" type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field
          label="Password"
          type="password"
          name="new-password"
          autoComplete="new-password"
          required
          minLength={MIN_PASSWORD}
          hint={`At least ${MIN_PASSWORD} characters.`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <Notice tone="error">{error}</Notice>}
        <SubmitButton busy={busy}>Create account</SubmitButton>
      </form>
      <p className="mono-sm text-[#3e423b]">
        Already have an account? <Link href="/sign-in" className="link-u">Sign in</Link>
      </p>
    </div>
  );
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!SUPABASE_ENABLED) return <NotConfigured />;
  if (sent) {
    return <Notice tone="success">If an account exists for that address, a link to choose a new password is on its way. It works once and expires after an hour.</Notice>;
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await (await getSupabase()).auth.resetPasswordForEmail(email.trim(), { redirectTo: callbackUrl('/account/new-password') });
    setBusy(false);
    if (err) setError(authMessage(err.message));
    else setSent(true);
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Email" type="email" name="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      {error && <Notice tone="error">{error}</Notice>}
      <SubmitButton busy={busy}>Send reset link</SubmitButton>
      <p className="mono-sm text-[#3e423b]">
        <Link href="/sign-in" className="link-u">Back to sign in</Link>
      </p>
    </form>
  );
}

export function NewPasswordForm() {
  const router = useRouter();
  const { user, loading } = useAccount();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!SUPABASE_ENABLED) return <NotConfigured />;
  if (loading) return <p className="mono-sm text-[#61655c]">Loading…</p>;
  if (!user) {
    return (
      <Notice tone="error">
        This page needs the link from your password-reset email. <Link href="/forgot-password" className="link-u">Request a new link</Link>.
      </Notice>
    );
  }
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < MIN_PASSWORD) {
      setError(`Please use at least ${MIN_PASSWORD} characters.`);
      return;
    }
    setBusy(true);
    setError(null);
    const { error: err } = await (await getSupabase()).auth.updateUser({ password });
    setBusy(false);
    if (err) setError(authMessage(err.message));
    else router.push('/account?password=changed');
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <Field
        label="New password"
        type="password"
        name="new-password"
        autoComplete="new-password"
        required
        minLength={MIN_PASSWORD}
        hint={`For ${user.email}. At least ${MIN_PASSWORD} characters.`}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && <Notice tone="error">{error}</Notice>}
      <SubmitButton busy={busy}>Save new password</SubmitButton>
    </form>
  );
}
