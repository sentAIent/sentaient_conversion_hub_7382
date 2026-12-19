import type { Metadata } from "next";
import Sidebar from "@/components/Sidebar";
import "./globals.css";

const geistSans = {
  variable: "--font-geist-sans",
  className: "font-sans",
};

const geistMono = {
  variable: "--font-geist-mono",
  className: "font-mono",
};

export const metadata: Metadata = {
  title: "Liquid",
  description: "Automated Finance & Accounting",
};

import { Toaster } from "react-hot-toast";
import { EntityProvider } from "@/context/EntityContext";
import ErrorBoundary from "@/components/ErrorBoundary";
import AiCfoCoPilot from "@/components/AiCfoCoPilot";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SoftwareApplication",
        "name": "Liquid",
        "applicationCategory": "FinanceApplication",
        "operatingSystem": "iOS, Android, Web",
        "description": "Autonomous AI Accounting, QuickBooks & TurboTax Parity, and Web3 Treasury Management.",
        "offers": {
          "@type": "Offer",
          "price": "29.00",
          "priceCurrency": "USD"
        }
      },
      {
        "@type": "Organization",
        "name": "sentAIent",
        "url": "https://liquid.sentaient.com",
        "logo": "https://liquid.sentaient.com/logo.png"
      },
      {
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "Does Liquid support full double-entry GAAP accounting?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, Liquid features a 4-digit Chart of Accounts, multi-way debit/credit bank rules, classified balance sheets, and indirect statement of cash flows."
            }
          },
          {
            "@type": "Question",
            "name": "Can Liquid calculate IRS tax returns on par with TurboTax?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, Liquid prepares Schedule C (1040), Form 1120, Form 1120-S, Form 1065, Form 4562, and Section 199A QBI deductions."
            }
          }
        ]
      }
    ]
  };

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script src="https://sentaient.com/maya-concierge.js" data-maya-app="liquid" async />
      </head>
      <body className="min-h-full flex bg-gray-50">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-blue-600 focus:text-white focus:rounded-lg focus:shadow-xl focus:outline-none"
        >
          Skip to main content
        </a>
        <EntityProvider>
          <Sidebar />
          <main id="main-content" tabIndex={-1} className="flex-1 p-8 overflow-y-auto focus:outline-none">
            <ErrorBoundary>
              {children}
            </ErrorBoundary>
            <Toaster position="top-right" />
            <AiCfoCoPilot />
          </main>
        </EntityProvider>
      </body>
    </html>
  );
}
