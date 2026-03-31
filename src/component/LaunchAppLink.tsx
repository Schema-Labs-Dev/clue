'use client';

import Link, {type LinkProps} from 'next/link';
import {useAppAuth} from '@/lib/auth/context';
import {buildLoginHref, normalizeNextPath} from '@/lib/auth/helpers';

type LaunchAppLinkProps = Omit<LinkProps, 'href'> &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
    hrefIfAuthenticated?: string;
    next?: string;
  };

export default function LaunchAppLink({
  children,
  hrefIfAuthenticated = '/console',
  next,
  ...props
}: LaunchAppLinkProps) {
  const {authenticated} = useAppAuth();
  const targetPath = normalizeNextPath(next ?? hrefIfAuthenticated);
  const href = authenticated
    ? hrefIfAuthenticated
    : buildLoginHref(targetPath);

  return (
    <Link href={href} {...props}>
      {children}
    </Link>
  );
}
