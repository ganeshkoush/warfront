import type { Metadata } from 'next';
import { AuthPage } from '@/components/account/AuthPage';
import { NewPasswordForm } from '@/components/account/AuthForms';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false } };

export default function NewPasswordPage() {
  return (
    <AuthPage title="New password" intro={<p>Choose a new password for your WARFRONT account. You stay signed in on this device afterwards.</p>}>
      <NewPasswordForm />
    </AuthPage>
  );
}
