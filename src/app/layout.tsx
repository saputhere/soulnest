import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Inter } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { HelpChat } from "@/components/help/HelpChat";
import { SiteGuard } from "@/components/security/SiteGuard";
import { siteContent } from "@/content/siteContent";

const SITE_URL = "https://soulnestlife.vercel.app";
const BRAND = siteContent.brand.name;
const TITLE = `${BRAND} | Slow letters and handmade keepsakes`;
const SITE_DESCRIPTION =
  "Write slow letters to pen pals on paper you choose, and receive handmade keepsakes packed by hand in Sri Lanka. A place where love never stops arriving.";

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
  // The browser tab shows this. Pages with their own title appear as "Their title | SoulNest".
  title: {
    default: TITLE,
    template: `%s | ${BRAND}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: BRAND,
  keywords: [
    "SoulNest",
    "pen pal letters",
    "slow letters",
    "handmade keepsakes Sri Lanka",
    "handmade stationery",
    "letters to a pen pal",
    "printed cards Sri Lanka",
    "bookmarks and postcards",
  ],
  authors: [{ name: BRAND }],
  creator: BRAND,
  publisher: BRAND,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: TITLE,
    description: SITE_DESCRIPTION,
    type: "website",
    url: SITE_URL,
    siteName: BRAND,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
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
    // Keep your real value from Search Console here.
    google: "PASTE_THE_CONTENT_VALUE_HERE",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8fb" },
    { media: "(prefers-color-scheme: dark)", color: "#1e1638" },
  ],
};

/** Structured data: tells Google what SoulNest is and what it offers. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: BRAND,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      areaServed: ["LK", "Worldwide"],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: BRAND,
      description: SITE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "Service",
      name: "SoulNest pen pal letters",
      provider: { "@id": `${SITE_URL}/#organization` },
      description:
        "Write slow letters to pen pals on paper you choose, with stamps, handwriting, and an arrival time based on distance.",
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