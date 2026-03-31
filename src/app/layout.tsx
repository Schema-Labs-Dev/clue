import AppProviders from '@/component/AppProviders';
import ErrorBoundary from '@/component/ErrorBoundary';
import RootChrome from '@/component/RootChrome';
import type {Metadata} from 'next';
import {DM_Sans, Bricolage_Grotesque, Google_Sans_Flex} from 'next/font/google';
import './globals.css';


const dmSans = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const googleSansFlex = Google_Sans_Flex({
  variable: '--font-google-sans',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Clue — The Operating System for Shared Ownership',
  description:
    'Clue lets teams structure and manage shared ownership of real-world assets on BNB Chain — property, businesses, investment deals — with fractional ERC-1155 tokens and automated on-chain payouts. Not just another RWA project. The infrastructure behind them.',
  keywords: [
    'shared ownership',
    'real-world assets',
    'RWA',
    'tokenization',
    'ERC-1155',
    'BNB Chain',
    'fractional ownership',
    'BUSD',
    'smart contracts',
    'automated payouts',
    'Clue',
  ],
  authors: [{name: 'Clue', url: 'https://useclue.com'}],
  creator: 'Clue',
  metadataBase: new URL('https://useclue.com'),
  icons: {
    icon: [
      {url: '/favicon.svg', type: 'image/svg+xml'},
      {url: '/favicon.ico', sizes: 'any'},
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    title: 'Clue — The Operating System for Shared Ownership',
    description:
      'Tokenize any asset, define ownership splits, and receive automated payouts on BNB Chain. Fractional ownership infrastructure for property, businesses, and investment deals.',
    siteName: 'Clue',
    url: 'https://useclue.com',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Clue — The Operating System for Shared Ownership',
    description:
      'Tokenize any asset, define ownership splits, and receive automated payouts on BNB Chain. Fractional ownership infrastructure for property, businesses, and investment deals.',
    creator: '@useclue',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${dmSans.variable} ${bricolage.variable} ${googleSansFlex.variable} ${dmSans.className} antialiased`}>
        <ErrorBoundary>
          <AppProviders>
            <RootChrome>{children}</RootChrome>
          </AppProviders>
        </ErrorBoundary>
      </body>
    </html>
  );
}
