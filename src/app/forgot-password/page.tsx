import type { Metadata } from 'next';
import { AuthPage } from '@/components/account/AuthPage';
import { ForgotPasswordForm } from '@/components/account/AuthForms';

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthPage title="Reset password" intro={<p>Enter the email address of your WARFRONT account and we will send you a link to choose a new password.</p>}>
      <ForgotPasswordForm />
    </AuthPage>
  );
}
