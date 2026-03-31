'use client';

import {useEffect, useState} from 'react';
import {PrivyProvider} from '@privy-io/react-auth';
import {bscTestnet} from 'viem/chains';
import {PRIVY_APP_ID, PRIVY_CLIENT_ID} from '@/lib/auth/constants';
import {AppAuthProvider} from '@/lib/auth/context';

function PrivyWrapper({children}: {children: React.ReactNode}) {
  return (
    <PrivyProvider
      appId={PRIVY_APP_ID}
      clientId={PRIVY_CLIENT_ID}
      config={{
        loginMethods: ['wallet', 'email'],
        supportedChains: [bscTestnet],
        defaultChain: bscTestnet,
        appearance: {
          walletChainType: 'ethereum-only',
        },
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'all-users',
          },
        },
      }}>
      <AppAuthProvider>{children}</AppAuthProvider>
    </PrivyProvider>
  );
}

export default function AppProviders({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return <>{children}</>;
  }

  return <PrivyWrapper>{children}</PrivyWrapper>;
}
