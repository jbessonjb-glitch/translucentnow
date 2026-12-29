import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";

const inter = Inter({ subsets: ["latin"] });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://translucentnow.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "TranslucentNow — Real Data Real News! | Market, Macro & Media Intelligence",
    template: "%s | TranslucentNow",
  },
  description:
    "Real Data Real News! TranslucentNow puts the math and truth first with real-time S&P 500, Index Futures, FRED macroeconomic causal trees, Metro vs. National comparisons, and Glass-Box NLP bias audits.",
  keywords: [
    "TranslucentNow",
    "Real Data Real News",
    "raw market data",
    "macroeconomic causal trees",
    "S&P 500 futures basis",
    "FRED economic data",
    "SOFR commercial real estate CPI",
    "news bias analyzer",
    "Monte Carlo market hypothesis",
    "Metro vs National housing data",
    "Seven Pelican LLC",
  ],
  authors: [{ name: "Seven Pelican LLC" }],
  creator: "Seven Pelican LLC",
  publisher: "TranslucentNow",
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: "TranslucentNow",
    title: "TranslucentNow — Real Data Real News!",
    description:
      "Puts the math and truth first. Real-time market indices, index futures carry spreads, causal macro transmission models, and transparent NLP news audits.",
  },
  twitter: {
    card: "summary_large_image",
    title: "TranslucentNow — Real Data Real News!",
    description:
      "Puts the math and truth first. Real-time market indices, causal macro transmission models, and transparent NLP news audits.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "TranslucentNow",
        legalName: "Seven Pelican LLC",
        url: SITE_URL,
        slogan: "Real Data Real News! Puts the math and truth first.",
        description:
          "Objective market intelligence, macroeconomic causal modeling, and transparent media framing analysis.",
      },
      {
        "@type": "WebSite",
        name: "TranslucentNow",
        url: SITE_URL,
        potentialAction: {
          "@type": "SearchAction",
          target: `${SITE_URL}/?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };

  return (
    <html lang="en">
      <body className={inter.className}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        {GA_ID && (
          <>
            <Script
              src={`https://googletagmanager.com{GA_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', '${GA_ID}', { page_path: window.location.pathname });`}
            </Script>
          </>
        )}
        {children}
      </body>
    </html>
  );
}
