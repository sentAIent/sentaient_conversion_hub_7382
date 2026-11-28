import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ApolloWrapper } from "../lib/ApolloWrapper";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Icebreaker Business | B2B Commerce Portal",
  description: "Drive hyper-local demand with Swarm Campaigns and Bounties.",
  keywords: ["Icebreaker", "B2B", "Commerce", "Swarm Campaigns", "Bounties", "Local Demand", "Retail Analytics"],
  openGraph: {
    title: "Icebreaker Business | B2B Commerce Portal",
    description: "Drive hyper-local demand with Swarm Campaigns and Bounties.",
    url: "https://sentaient.com",
    siteName: "Icebreaker Business",
    images: [
      {
        url: "https://sentaient.com/og-image.png", // Ensure this image exists or replace with actual
        width: 1200,
        height: 630,
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Icebreaker Business | B2B Commerce Portal",
    description: "Drive hyper-local demand with Swarm Campaigns and Bounties.",
    images: ["https://sentaient.com/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/manifest.json",
  alternates: {
    canonical: "https://sentaient.com",
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "name": "Sentaient / Icebreaker",
      "url": "https://sentaient.com",
      "logo": "https://sentaient.com/icon-512.png"
    },
    {
      "@type": "SoftwareApplication",
      "name": "Icebreaker Venue OS",
      "operatingSystem": "iOS, Android, Web",
      "applicationCategory": "BusinessApplication",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      }
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "How does Icebreaker integrate with venue POS and door operations?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Icebreaker connects directly to venue workflows via real-time GraphQL subscriptions, Express Drink Ordering, Table Quorum, and configurable perk thresholds."
          }
        },
        {
          "@type": "Question",
          "name": "Is patron data encrypted and GDPR compliant?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. Icebreaker enforces Supabase Row-Level Security (RLS), in-app account deletion, and one-click GDPR JSON data export."
          }
        }
      ]
    }
  ]
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className={`${inter.className} min-h-full flex flex-col bg-black text-white`}>
        <ApolloWrapper>
          {children}
        </ApolloWrapper>
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js').catch(()=>{});});}`,
          }}
        />
      </body>
    </html>
  );
}
