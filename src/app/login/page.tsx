import type { Metadata } from 'next';
import { LoginScreen } from '@/ui/login/LoginScreen';

export const metadata: Metadata = {
  title: 'Sign in · Throughline',
};

export default function LoginPage() {
  return <LoginScreen />;
}
