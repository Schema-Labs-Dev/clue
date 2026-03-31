import { Suspense } from 'react';
import RefreshContent from './RefreshContent';

export const dynamic = 'force-dynamic';

export default function RefreshPage() {
  return (
    <Suspense>
      <RefreshContent />
    </Suspense>
  );
}
