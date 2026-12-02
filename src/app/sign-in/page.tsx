import type { Metadata } from 'next';
import { AuthPage } from '@/components/account/AuthPage';
import { SignInForm } from '@/components/account/AuthForms';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to WARFRONT with your email or GitHub to keep your saved items and Field Log progress on every device.',
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <AuthPage title="Sign in">
      <SignInForm />
    </AuthPage>
  );
}
