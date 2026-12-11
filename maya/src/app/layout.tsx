import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { SupabaseProvider } from '@/components/supabase-provider';
import { CookieBanner } from '@/components/cookie-banner';
import { TelemetryMonitor } from '@/components/ui/telemetry';
import { BiometricGate } from '@/components/BiometricGate';
import { GlobalErrorBoundary } from '@/components/global-error-boundary';

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://sentaient.ai'),
  title: "Maya | AI Companion & Bidirectional Language Studio",
  description: "Interactive AI companion, bidirectional language tutor across 13 global languages, and voice/vision productivity studio.",
  manifest: "/manifest.json",
  openGraph: {
    type: 'website',
    title: 'Maya | AI Companion & Language Immersion Studio',
    description: 'Real-time interactive avatar with full-duplex voice, 24 bidirectional language tracks, IELTS coaching, and local-first privacy.',
    url: 'https://sentaient.ai/maya',
    siteName: 'Sentaient Maya',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'Maya AI Companion' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Maya | AI Companion & Language Studio',
    description: 'Practice 13 languages bidirectionally with a real-time interactive AI tutor.',
    images: ['/opengraph-image'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Maya",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#06b6d4" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;700&display=swap" rel="stylesheet" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              {
                '@context': 'https://schema.org',
                '@type': 'SoftwareApplication',
                name: 'Maya / Sentaient',
                applicationCategory: 'EducationalApplication',
                operatingSystem: 'Web, iOS, Android',
                description: 'Interactive AI companion and bidirectional language immersion tutor.',
              },
              {
                '@context': 'https://schema.org',
                '@type': 'Organization',
                name: 'Sentaient',
                url: 'https://sentaient.ai',
              },
              {
                '@context': 'https://schema.org',
                '@type': 'FAQPage',
                mainEntity: [
                  {
                    '@type': 'Question',
                    name: 'Which languages does Maya teach bidirectionally?',
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: 'Maya teaches English <-> Spanish, French, Japanese, Korean, Mandarin, German, Italian, Portuguese, Arabic, Hindi, Vietnamese, and Russian.',
                    },
                  },
                ],
              },
            ]),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var origWarn = console.warn;
                console.warn = function() {
                  if (arguments[0] && typeof arguments[0] === 'string' && arguments[0].indexOf('THREE.Clock: This module has been deprecated') !== -1) {
                    return;
                  }
                  return origWarn.apply(console, arguments);
                };
              })();
            `,
          }}
        />
      </head>
      <body className="font-body antialiased">
        <GlobalErrorBoundary>
          <SupabaseProvider>
            <BiometricGate>
              {children}
              <Toaster />
              <CookieBanner />
              <TelemetryMonitor />
            </BiometricGate>
          </SupabaseProvider>
        </GlobalErrorBoundary>
      </body>
    </html>
  );
}
