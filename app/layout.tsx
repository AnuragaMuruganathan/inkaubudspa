import type { Metadata, Viewport } from 'next';
import { Raleway, Spectral } from 'next/font/google';
import './globals.css';

const raleway = Raleway({ subsets: ['latin'], variable: '--font-display', display: 'swap' });
const spectral = Spectral({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-text', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://inkaubudspa.com'),
  title: 'INKA Ubud Spa | Massages, Facials, Nails and Hair in Ubud, Bali',
  description: 'A boutique spa in the centre of Ubud, Bali. Signature massages, flower baths, facials, nail care and hair treatments for single guests and couples.',
  openGraph: { title: 'INKA Ubud Spa', description: 'A boutique spa in the centre of Ubud, Bali.', images: ['/img/og.jpg'], type: 'website' },
};
export const viewport: Viewport = { themeColor: '#e6e0d6', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${raleway.variable} ${spectral.variable}`}>
      <body>{children}</body>
    </html>
  );
}
