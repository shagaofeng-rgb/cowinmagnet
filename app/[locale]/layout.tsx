import SiteDocument, { metadata as siteMetadata } from "@/app/SiteDocument";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { defaultLocale, getDirection, isLocale, locales } from "@/lib/i18n";

type LocaleLayoutProps = {
  children: ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// The edge proxy already returns X-Robots-Tag for untranslated locales. Keep
// the document metadata in agreement so alternate URLs stay excluded even
// when an intermediary does not preserve that response header.
export async function generateMetadata({ params }: LocaleLayoutProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale) || locale === defaultLocale) return siteMetadata;
  return { ...siteMetadata, robots: { index: false, follow: true } };
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <SiteDocument locale={locale}><div className="locale-shell" lang={locale} dir={getDirection(locale)}>{children}</div></SiteDocument>;
}
