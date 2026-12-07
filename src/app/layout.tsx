import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { HelpChat } from "@/components/help/HelpChat";
import { SiteGuard } from "@/components/security/SiteGuard";
import { siteContent } from "@/content/siteContent";

const SITE_URL = "https://soulnestlife.vercel.app";
const SITE_DESCRIPTION =
  "Handmade monthly boxes from Sri Lanka, slow letters to pen pals, printed cards and posted keepsakes. A warm membership from $19 USD a month.";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SoulNest | Handmade boxes, pen pal letters and printing from Sri Lanka",
    template: `%s | ${siteContent.brand.name}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: siteContent.brand.name,
  keywords: [
    "SoulNest",
    "handmade box subscription Sri Lanka",
    "pen pal letters",
    "slow letters",
    "printed cards Sri Lanka",
    "handmade stationery",
    "letters to a pen pal",
    "monthly keepsake box",
  ],
  authors: [{ name: siteContent.brand.name }],
  creator: siteContent.brand.name,
  publisher: siteContent.brand.name,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "SoulNest | A place where love never stops arriving",
    description: SITE_DESCRIPTION,
    type: "website",
    url: SITE_URL,
    siteName: siteContent.brand.name,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "SoulNest | A place where love never stops arriving",
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "PASTE_THE_CONTENT_VALUE_HERE",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1638" },
  ],
};

/** Structured data: tells Google what SoulNest is, what it offers, and where to find it. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: siteContent.brand.name,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      areaServed: ["LK", "Worldwide"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: siteContent.brand.name,
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Service",
      name: "SoulNest monthly handmade box",
      provider: { "@id": `${SITE_URL}/#organization` },
      description: "A monthly box of handmade items, printed cards and posted keepsakes, packed in Sri Lanka.",
      offers: {
        "@type": "Offer",
        price: "19",
        priceCurrency: "USD",
        billingIncrement: "P1M",
      },
    },
    {
      "@type": "Service",
      name: "SoulNest pen pal letters",
      provider: { "@id": `${SITE_URL}/#organization` },
      description:
        "Write slow letters to pen pals on paper you choose, with stamps, handwriting, and an arrival time based on distance.",
    },
  ],
};

interface RootLayoutProps {
  readonly children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable}`} suppressHydrationWarning>
      <body className="bg-canvas font-sans text-ink antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
        <SiteGuard />
        {children}
        <HelpChat />
      </body>
    </html>
  );
}