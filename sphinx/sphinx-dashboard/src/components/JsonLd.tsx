import React from 'react';

export function JsonLd() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "SPHINX Tactical OS",
    "operatingSystem": "iOS, Android, Web, macOS, Linux, Windows",
    "applicationCategory": "GeospatialNavigationApplication",
    "offers": [
      {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
        "description": "Operator Free Tier"
      },
      {
        "@type": "Offer",
        "price": "29",
        "priceCurrency": "USD",
        "description": "Pro Tactical Monthly Subscription"
      },
      {
        "@type": "Offer",
        "price": "99",
        "priceCurrency": "USD",
        "description": "Sovereign Sentinel Monthly Subscription"
      }
    ],
    "author": {
      "@type": "Organization",
      "name": "SentAIent",
      "url": "https://sentaient.com"
    },
    "description": "Global defense, search and rescue, geospatial intelligence, radar, celestial, and SIGINT situational awareness platform."
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}
