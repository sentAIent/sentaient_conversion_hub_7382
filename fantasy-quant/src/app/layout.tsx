import type { Metadata, Viewport } from "next";
import dynamic from "next/dynamic";
import "./globals.css";

const geistSans = { variable: "font-sans" };
const geistMono = { variable: "font-mono" };

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#020617",
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://fantasyquant.com"),
  title: "FantasyQuant | AI Fantasy Sports & Quant Engine",
  description:
    "Next-generation sports analytics, 10Hz RFID telemetry, Student-t Copula modeling, and syndicate paper trading.",
  openGraph: {
    title: "FantasyQuant | AI Fantasy Sports & Quant Engine",
    description:
      "Institutional NFL analytics, 10Hz RFID kinematic telemetry, Student-t Copula SGP modeling, and 150-max DFS optimization.",
    url: "https://fantasyquant.com",
    siteName: "FantasyQuant",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FantasyQuant | AI Fantasy Sports & Quant Engine",
    description:
      "Institutional NFL analytics, 10Hz telemetry, Copula modeling, and 1-Click DFS & Pick'em optimization.",
  },
};

import { SubscriptionProvider } from "@/components/SubscriptionContext";
import { BetSlipProvider } from "@/components/social/BetSlipContext";
import { BetSlip } from "@/components/social/BetSlip";
import UniversalMobileBridge from "@/components/mobile/UniversalMobileBridge";
import { MobileBottomNav } from "@/components/mobile/MobileBottomNav";
import GlobalErrorBoundary from "@/components/common/GlobalErrorBoundary";
import { LocaleProvider } from "@/components/i18n/LocaleProvider";
import AnalyticsRouteTracker from "@/components/analytics/AnalyticsRouteTracker";
import { ToastProvider } from "@/components/common/ToastProvider";
import GlobalFooter from "@/components/navigation/GlobalFooter";
import CategorizedMegaNavbar from "@/components/navigation/CategorizedMegaNavbar";

const JarvisChat = dynamic(() => import("@/components/chat/JarvisChat"));
const MayaQuantPopup = dynamic(() => import("@/components/maya/MayaQuantPopup"));
const DiscrepancyFeedbackWidget = dynamic(() =>
  import("@/components/feedback/DiscrepancyFeedbackWidget").then(
    (m) => m.DiscrepancyFeedbackWidget
  )
);
const AppStoreRejectionShield = dynamic(
  () => import("@/components/compliance/AppStoreRejectionShield")
);
const ProductTourModal = dynamic(
  () => import("@/components/onboarding/ProductTourModal")
);

const JSON_LD_SCHEMA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Sentaient / FantasyQuant",
      url: "https://fantasyquant.com",
    },
    {
      "@type": "SoftwareApplication",
      name: "FantasyQuant",
      applicationCategory: "SportsApplication",
      operatingSystem: "Web, iOS, Android",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
    {
      "@type": "FAQPage",
      mainEntity: [
        {
          "@type": "Question",
          name: "What is 10Hz RFID Telemetry in FantasyQuant?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "10Hz RFID telemetry samples player location, sprint velocity, and catch-point separation every 100 milliseconds.",
          },
        },
        {
          "@type": "Question",
          name: "Does FantasyQuant accept real-money wagers?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. FantasyQuant is strictly a quantitative analytics and research platform.",
          },
        },
      ],
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD_SCHEMA) }}
        />
        <script src="https://sentaient.com/maya-concierge.js" data-maya-app="fantasy" async />
      </head>
      <body className="min-h-full flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-cyan-500 focus:text-slate-950 focus:px-3 focus:py-1.5 focus:rounded-lg focus:text-xs focus:font-bold"
        >
          Skip to main content
        </a>
        <GlobalErrorBoundary>
          <LocaleProvider>
            <ToastProvider>
              <SubscriptionProvider>
                <BetSlipProvider>
                  <AnalyticsRouteTracker />
                  <UniversalMobileBridge />
                  <CategorizedMegaNavbar />
                  <div id="main-content" role="main" className="flex-1 flex flex-col">
                    {children}
                  </div>
                  <GlobalFooter />
                  <BetSlip />
                  <MayaQuantPopup />
                  <DiscrepancyFeedbackWidget />
                  <JarvisChat />
                  <AppStoreRejectionShield />
                  <MobileBottomNav />
                  <ProductTourModal />
                </BetSlipProvider>
              </SubscriptionProvider>
            </ToastProvider>
          </LocaleProvider>
        </GlobalErrorBoundary>
      </body>
    </html>
  );
}
