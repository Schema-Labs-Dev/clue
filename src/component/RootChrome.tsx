'use client';

import {usePathname} from 'next/navigation';
import Footer from '@/component/Footer';
import ScrollNavbar from '@/component/ScrollNavbar';

const CHROMELESS_ROUTES = new Set(['/login', '/refresh']);

export default function RootChrome({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hideChrome =
    pathname.startsWith('/console') || CHROMELESS_ROUTES.has(pathname);

  return (
    <>
      {!hideChrome && <ScrollNavbar />}
      {children}
      {!hideChrome && <Footer />}
    </>
  );
}
