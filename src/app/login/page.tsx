import { Suspense } from 'react';
import AuthScreen from '@/component/AuthScreen';

export const dynamic = 'force-dynamic';

export default function LoginPage() {
  return (
    <Suspense>
      <AuthScreen />
    </Suspense>
  );
}
