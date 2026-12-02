import type { Metadata } from 'next';
import { AuthPage } from '@/components/account/AuthPage';
import { SignUpForm } from '@/components/account/AuthForms';

export const metadata: Metadata = {
  title: 'Create an account',
  description: 'Create a free WARFRONT account to keep your saved items and Field Log progress on every device.',
  robots: { index: false },
};

export default function SignUpPage() {
  return (
    <AuthPage title="Create account">
      <SignUpForm />
    </AuthPage>
  );
}
