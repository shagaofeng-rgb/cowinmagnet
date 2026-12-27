import editions from "@/data/fieldEditions.json";
import december from "@/data/decemberEditions.json";
import { getPublicCmsCards } from "@/lib/cmsStore";
import { isIndexableBlog } from "@/lib/blogContentPolicy";
import { PRODUCTS_PER_PAGE } from "@/components/PaginatedProductCatalog";
import { catalogMetadata } from "@/lib/catalogMetadata";
import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetailExperience, productSeoDescription, productSeoTitle } from "@/components/ProductDetailExperience";
import { ProductCategoryPage } from "@/components/ProductCategoryPage";
import { products } from "@/data/products";
import { getProductSearchLanding } from "@/data/productSearchLandings";
import { getProductBySlugWithCms } from "@/lib/productCms";
import { getDictionary, isLocale, locales, localizedPageAlternates, localizedPageRobots, type Locale } from "@/lib/i18n";
import { getProductCategoryPage, productCategoryPages } from "@/lib/productCategories";
import { getProductsWithCms } from "@/lib/productCms";
import { absoluteUrl } from "@/lib/seo";
import { getProductSection } from "@/lib/productSections";
import { getLocalizedProductTitle } from "@/lib/productLocalizedTitle";
import { productCategories } from "@/data/products";
import { getPublicUi } from "@/lib/publicUi";
import { getLocalizedProductSummary } from "@/lib/productLocale";

type PageProps = { params: Promise<{ locale: string; slug: string }>; searchParams?: Promise<{ page?: string; family?: string; section?: string }> };


export function generateStaticParams() {
  return locales.flatMap((locale) => [...products.map((product) => ({ locale, slug: product.slug })), ...productCategoryPages.map((category) => ({ locale, slug: category.slug }))]);
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  await connection();
  const { locale, slug } = await params;
  const product = await getProductBySlugWithCms(slug);
  const current = isLocale(locale) ? locale : "en";
  const category = getProductCategoryPage(slug);
  if (category) {
    const categoryIndex = productCategories.indexOf(category.category);
    const title = current === "en" ? category.category : getPublicUi(current).productCategories[categoryIndex] || category.category;
    const description = current === "en" ? category.description : getDictionary(current).products.description;
    const count = (await getProductsWithCms()).filter(item => item.category === category.category).length;
    return catalogMetadata(current, "/products/" + category.slug, title, description, await searchParams, count, PRODUCTS_PER_PAGE);
  }
  if (!product) return {};
  const landing = getProductSearchLanding(product.slug, current);
  const path = `/products/${product.slug}`;
  const title = landing?.title || (current === "en" ? productSeoTitle(product) : `${getLocalizedProductTitle(product, current)} | ${getDictionary(current).products.eyebrow}`);
  const description = landing?.summary || (current === "en" ? productSeoDescription(product) : getLocalizedProductSummary(product, current));
  return {
    title,
    description,
    alternates: localizedPageAlternates(current, path),
    ...(landing ? { robots: localizedPageRobots(current, path) } : {}),
    openGraph: {
      title,
      description,
      url: absoluteUrl(`/${current}/products/${product.slug}`),
      images: [product.image]
    },
    twitter: { card: "summary_large_image", title, description, images: [product.image] }
  };
}
export default async function Page({ params, searchParams }: PageProps) {
  await connection();
  const { locale, slug } = await params;
  const query = await searchParams;
  const product = await getProductBySlugWithCms(slug);
  const category = getProductCategoryPage(slug);
  if (!isLocale(locale)) notFound();
  if (category) {
    const catalogue = await getProductsWithCms();
    return <ProductCategoryPage locale={locale as Locale} category={category} products={catalogue.filter((item) => item.category === category.category)} requestedPage={query?.page} requestedFamily={query?.family} />;
  }
  if (!product) notFound();
  const candidates = locale === "en" ? Object.entries({...editions,...december}).filter(([,entry])=>entry.product === slug) : [];
  const active = candidates.length ? await getPublicCmsCards("blog").catch(()=>[]) : [];
  const notes = candidates.flatMap(([key,entry]) => active.some((post:{slug:string;title:string})=>post.slug===key && post.title===entry.original && isIndexableBlog(post)) ? [{slug:key,title:entry.title}] : []).slice(0,2);
  return <ProductDetailExperience notes={notes} locale={locale as Locale} product={product} initialSection={getProductSection(query?.section)} />;
}
