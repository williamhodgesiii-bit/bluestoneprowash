import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import { chatWidget, contactOpensChat, site } from "@/lib/site";
import { getSiteUrl } from "@/lib/url";
import { businessNode, graph, webSiteNode } from "@/lib/schema";
import { JsonLd } from "@/components/seo/JsonLd";
import { Analytics } from "@/components/analytics/Analytics";
import { Header } from "@/components/sections/Header";
import { Footer } from "@/components/sections/Footer";
import { MobileCallBar } from "@/components/sections/MobileCallBar";
import { ChatLinks } from "@/components/ChatLinks";
import "./globals.css";

// Fonts are served from the site itself (app/fonts) rather than fetched from
// Google at build time: Google sometimes answers with font links this version
// of Next.js can't handle, which fails the deploy. Latin set only, which covers
// every character on the site.
const archivo = localFont({
  src: "./fonts/archivo-latin.woff2",
  weight: "600 900",
  variable: "--font-archivo",
  display: "swap",
});

const inter = localFont({
  src: "./fonts/inter-latin.woff2",
  weight: "100 900",
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${site.name} · ${site.tagline}`,
    template: `%s · ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    "pressure washing Birmingham",
    "soft washing Birmingham AL",
    "roof cleaning Birmingham",
    "window cleaning Birmingham",
    "house washing Hoover Vestavia Mountain Brook",
    "driveway cleaning Alabama",
  ],
  authors: [{ name: site.name }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: site.name,
    title: `${site.name} · ${site.tagline}`,
    description: site.description,
    images: [{ url: "/og-truck.jpg", width: 1200, height: 630, alt: site.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} · ${site.tagline}`,
    description: site.description,
    images: ["/og-truck.jpg"],
  },
  alternates: { canonical: siteUrl },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#0561bb",
  colorScheme: "light",
};

// Site-wide entity graph: the business and the website it publishes. Individual
// pages add their own WebPage/BreadcrumbList/Service/FAQ nodes that reference
// these by @id. Reviews/ratings are derived from the verified Google reviews in
// lib/site.ts — keep that list in sync with the live profile so numbers stay honest.
const siteGraph = graph([businessNode(siteUrl), webSiteNode(siteUrl)]);

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${archivo.variable} ${inter.variable}`}>
      <body className="antialiased">
        <Header />
        <main>{children}</main>
        <Footer />
        {/* The chat bubble sits bottom-right, where the mobile call bar would
            cover it; the sticky header keeps a Call button on phones. */}
        {!chatWidget.widgetId && <MobileCallBar />}
        <JsonLd data={siteGraph} />
        <Analytics />
        {chatWidget.widgetId && (
          <Script
            id="chat-widget"
            src={chatWidget.loaderSrc}
            data-resources-url={chatWidget.resourcesUrl}
            data-widget-id={chatWidget.widgetId}
            strategy="afterInteractive"
          />
        )}
        {contactOpensChat && <ChatLinks />}
      </body>
    </html>
  );
}
