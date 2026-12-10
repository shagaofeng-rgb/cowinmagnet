import type { Metadata } from "next";
import { IndustrialHomePage } from "@/components/industrial-home/IndustrialHomePage";
import { getDictionary, isLocale, localizedPageAlternates, localizedPageRobots, type Locale } from "@/lib/i18n";
import { absoluteUrl } from "@/lib/seo";
import "../industrial-home.css";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const current = isLocale(locale) ? locale : "en";
  const t = getDictionary(current);
  return {
    title: t.home.seoTitle,
    description: t.home.metaDescription,
    robots: localizedPageRobots(current, "/"),
    alternates: localizedPageAlternates(current, "/"),
    openGraph: {
      title: t.home.seoTitle,
      description: t.home.metaDescription,
      url: absoluteUrl(`/${current}`),
      images: ["/images/generated/home-hero-option-two-branded-20261009.webp"]
    }
  };
}

export default async function Page({ params }: PageProps) {
  const { locale } = await params;
  return <IndustrialHomePage locale={(isLocale(locale) ? locale : "en") as Locale} />;
}
