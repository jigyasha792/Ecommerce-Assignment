import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import { AppShell } from '@/components/AppShell';
import './globals.css';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'MoodMart — A little happiness from someone unknown',
  description:
    'Share your mood anonymously and receive a thoughtful surprise package curated from the MoodMart shop.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={poppins.variable}>
      <body className="min-h-screen font-sans antialiased text-[#4C1D4F]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
