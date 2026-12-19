import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Toaster } from 'react-hot-toast';

import Sidebar from '@/components/layout/Sidebar';
import { WorkspaceProvider } from '@/components/providers/WorkspaceProvider';
import { AuthProvider } from '@/components/providers/AuthProvider';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  title: 'SentAIent Autopilot Studio — Autonomous AI Growth & Ad Engine',
  description:
    'Full-stack autonomous marketing studio: multi-format ad synthesis, Bayesian ROAS attribution, email/SMS lifecycle drips, and live competitor ad intelligence.',
  openGraph: {
    type: 'website',
    title: 'SentAIent Autopilot Studio',
    description: 'Autonomous AI Growth, Multi-Touch ROAS Attribution & Campaign Orchestration.',
    url: 'https://sentaient.com/autopilot',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SentAIent Autopilot Studio',
    description: 'Autonomous AI Growth & Campaign Orchestration.',
  },
};

const JSON_LD_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'SentAIent Autopilot Studio',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, iOS, Android',
  url: 'https://sentaient.com/autopilot',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preload" as="style" href="/globals.css" fetchPriority="high" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_SCHEMA) }}
        />
        <script src="https://sentaient.com/maya-concierge.js" data-maya-app="autopilot" async />
      </head>
      <body className="flex h-screen overflow-hidden bg-[#202733]">
        <AuthProvider>
          <WorkspaceProvider>
            <Toaster 
              position="top-center"
              toastOptions={{
                style: {
                  background: '#202733',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  backdropFilter: 'blur(10px)',
                },
              }}
            />
            <Sidebar />
            <main className="flex-1 overflow-y-auto relative">
              {children}
            </main>
          </WorkspaceProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
