import type { Metadata } from "next";
import { localizedPageAlternates, type Locale } from "@/lib/i18n";

const label = { en: "Page", es: "Página", pt: "Página", ar: "صفحة", fr: "Page", ru: "Страница" };

export function catalogMetadata(locale: Locale, path: string, title: string, description: string,
  query: Record<string, unknown> | undefined, count: number, size: number): Metadata {
  const page = query?.page ?? "1";
  const filtered = ["category", "family", "application", "installation", "industry", "q"].some(key => Boolean(query?.[key]));
  const valid = typeof page === "string" && /^[1-9]\d*$/.test(page) && Number(page) <= Math.ceil(count / size);
  const indexed = valid && !filtered && locale === "en";
  const pagePath = path + (!filtered && valid && page !== "1" ? "?page=" + page : "");
  const suffix = pagePath === path ? "" : " · " + label[locale] + " " + page;
  const alternates = localizedPageAlternates(locale, pagePath);
  const images = ["/images/catalog/page-1-image-9-2546x1532-cowin-brand-20261001.jpg"];
  return {
    title: title + suffix, description: description + suffix,
    alternates: indexed ? alternates : { canonical: alternates.canonical },
    robots: { index: indexed, follow: true },
    openGraph: { images, title: title + suffix, description: description + suffix, url: alternates.canonical, type: "website" },
    twitter: { images, card: "summary_large_image", title: title + suffix, description: description + suffix }
  };
}
