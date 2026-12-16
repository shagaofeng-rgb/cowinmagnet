import { getDirection, type Locale } from "@/lib/i18n";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import AnalyticsTracker from "@/components/AnalyticsTracker";
import MetaPixel from "@/components/MetaPixel";
import { WhatsAppFloatingButton } from "@/components/WhatsAppFloatingButton";
import { organizationSchema } from "@/lib/seo";
import { site } from "@/data/site";
import "./globals.css";
import "./interiors.css";
import "./industrial-home.css";
import "./field-guide.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "COWIN MAGNET | Magnetic Separator Supplier",
    template: "%s | COWIN MAGNET"
  },
  description: site.description,
  openGraph: {
    type: "website",
    url: site.url,
    title: "COWIN MAGNET | Magnetic Separator Supplier",
    description: site.description,
    images: ["/images/catalog/page-1-image-9-2546x1532-cowin-brand-20261001.jpg"]
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/favicon-cowin-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-cowin-48.png", sizes: "48x48", type: "image/png" }
    ],
    apple: [{ url: "/apple-touch-icon-cowin.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"]
  },
  manifest: "/site.webmanifest"
};

export default function SiteDocument({ children, locale = "en" }: Readonly<{ children: React.ReactNode; locale?: Locale }>) {
  return (
    <html lang={locale} dir={getDirection(locale)}>
      <body>
        <JsonLd data={organizationSchema()} />
        <Suspense fallback={null}>
          <MetaPixel pixelId={process.env.NEXT_PUBLIC_META_PIXEL_ID} />
        </Suspense>
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        <Header />
        <main>{children}</main>
        <Footer />
        <WhatsAppFloatingButton />
      </body>
    </html>
  );
}
