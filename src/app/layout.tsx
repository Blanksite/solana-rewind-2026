import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Fraunces, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Rewind 2026 — Your Money Rhythm on Solana',
  description:
    'Paste any Solana address to unwrap your 2026 money rhythm, spot the #1 habit costing you returns, and get your personal 2027 rule in plain English. Powered by CoinGecko Onchain API.',
  openGraph: {
    title: 'Rewind 2026 — Your Money Rhythm on Solana',
    description:
      'Your 2026 Solana Wrapped & Personal Money-Habit Coach. Zero wallet connect required.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Rewind 2026 — Your Money Rhythm on Solana',
    description:
      'Unwrap your 2026 Solana Persona & 2027 Money-Habit Rule in <5 seconds. Privacy-safe % Only cards.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${fraunces.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="font-sans bg-tempo-canvas text-[#F6F5F2] min-h-screen selection:bg-aurora-lime selection:text-obsidian">
        {children}
      </body>
    </html>
  );
}
