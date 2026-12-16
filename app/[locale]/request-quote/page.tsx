import { selectionCopy } from "@/lib/selectionCopy";
import type { Metadata } from "next";
import { getProductBySlugWithCms, getProductsWithCms } from "@/lib/productCms";
import { getProductDetailProfile } from "@/data/productDetailProfiles";
import { getProductSearchLanding } from "@/data/productSearchLandings";
import { getLocalizedProductTitle } from "@/lib/productLocalizedTitle";
import { getProductInquiryModel } from "@/lib/productDisplay";
import { LocalizedRequestQuotePage } from "@/components/InnerCompanyPages";
import { getDictionary, isLocale, localizedPageAlternates, type Locale } from "@/lib/i18n";
import { getIndustrialHomeCopy } from "@/lib/industrialHomeLocale";
import { readEngineeringPrefill } from "@/lib/engineeringPrefill";

type PageProps = { params: Promise<{ locale: string }>; searchParams?: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const current = isLocale(locale) ? locale : "en";
  const t = getDictionary(current);
  return { title: t.requestQuote.seoTitle, description: t.requestQuote.metaDescription, alternates: localizedPageAlternates(current, "/request-quote") };
}

export default async function Page({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const current: Locale = isLocale(locale) ? locale : "en";
  const query = await searchParams;
  const name = typeof query?.product === "string" ? query.product.trim().slice(0, 180) : "";
  const productBySlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) ? await getProductBySlugWithCms(name) : undefined;
  const legacyMatch = !productBySlug && name
    ? (await getProductsWithCms({ includeConfirmedFacts: false })).find((item) => item.name === name || getLocalizedProductTitle(item, current) === name)
    : undefined;
  const product = productBySlug || (legacyMatch ? await getProductBySlugWithCms(legacyMatch.slug) : undefined);
  const title = product ? getLocalizedProductTitle(product, current) : "";
  const selected = product ? {
    title,
    image: product.image,
    context: {
      name: title,
      slug: product.slug,
      category: product.category,
      applicationFields: getProductSearchLanding(product.slug, current)?.applicationFields,
      family: getProductDetailProfile(product).family,
      model: getProductInquiryModel(product)
    }
  } : undefined;
  const prefill = readEngineeringPrefill(query, getIndustrialHomeCopy(current), selectionCopy[current]);
  return <LocalizedRequestQuotePage locale={current} selected={selected} defaultProduct={name} prefill={prefill} />;
}
