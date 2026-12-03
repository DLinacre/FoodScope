import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://foodscope-nine.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'LIN4CRE FoodScope — Evidence-Based Food Scanner & Ingredient Intelligence',
    template: '%s | FoodScope',
  },
  description:
    'Scan barcodes or ingredient labels to inspect nutrition, NOVA processing, UK FSA & EFSA additive assessments, 14 UK allergens, and transparent FoodScope Scores. Free and privacy-first.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    type: 'website',
    siteName: 'LIN4CRE FoodScope',
    title: 'LIN4CRE FoodScope — Evidence-Based Food Scanner',
    description:
      'Transparent food intelligence powered by Open Food Facts, UK Food Standards Agency registers, and EFSA OpenFoodTox.',
    url: SITE_URL,
  },
};

export const viewport: Viewport = {
  themeColor: '#090e0c',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col antialiased">
        <ServiceWorkerRegister />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[var(--fs-accent)] focus:text-black focus:font-semibold"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
