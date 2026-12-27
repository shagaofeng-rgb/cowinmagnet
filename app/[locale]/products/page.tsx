import Link from "next/link";
import { catalogMetadata } from "@/lib/catalogMetadata";
import { connection } from "next/server";
import type { Metadata } from "next";
import { PageHero } from "@/components/PageHero";
import { InnerPage } from "@/components/InnerPage";
import { getPublicUi } from "@/lib/publicUi";
import { catalogLabels } from "@/lib/interiorLocale";
import { getLocalizedProductTitle } from "@/lib/productLocalizedTitle";
import { PaginatedProductCatalog, PRODUCTS_PER_PAGE } from "@/components/PaginatedProductCatalog";
import { getProductCategoryNamesWithCms, getProductsWithCms } from "@/lib/productCms";
import { getDictionary, isLocale, type Locale } from "@/lib/i18n";

type PageProps = { params: Promise<{ locale: string }>; searchParams?: Promise<{ category?: string; page?: string; family?: string; q?: string; application?: string; installation?: string }> };


export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const current = isLocale(locale) ? locale : "en";
  const t = getDictionary(current);
  return catalogMetadata(current, "/products", t.products.seoTitle, t.products.metaDescription, await searchParams, (await getProductsWithCms({includeConfirmedFacts:false})).length, PRODUCTS_PER_PAGE);
}

export default async function Page({ params, searchParams }: PageProps) {
  await connection();
  const { locale } = await params;
  const query = await searchParams;
  const productList = await getProductsWithCms({includeConfirmedFacts:false});
  const categoryList = await getProductCategoryNamesWithCms(productList);
  const current = (isLocale(locale) ? locale : "en") as Locale;
  const t = getDictionary(current);
  const ui = getPublicUi(current);
  const featured = productList.find((item) => item.slug === "permanent-overband-magnetic-separator") || productList[0];
  return <InnerPage locale={current} title={t.nav.products} variant="catalog">
    <PageHero eyebrow={ui.catalog} title={catalogLabels[current].catalogTitle} description={current === "en" ? "Explore magnetic separation equipment for metal removal, material purification and recovery." : t.products.description} image={featured?.image} imageAlt={featured ? getLocalizedProductTitle(featured, current) : undefined} mediaStyle="equipment" primaryHref="" />
    <PaginatedProductCatalog locale={current} products={productList} categories={categoryList} selectedCategory={query?.category} requestedPage={query?.page} requestedFamily={query?.family} keyword={query?.q} requestedApplication={query?.application} requestedInstallation={query?.installation} />
    {!query?.category && !query?.family && !query?.q && !query?.application && !query?.installation && (!query?.page || query.page === "1") &&
      <section className="inner-container equipment-directory" aria-label={ui.categories}>
        <h2>{ui.allProducts} · {productList.length}</h2>
        {categoryList.map((group, i) => {
          const items = productList.filter(p => p.category === group);
          if (!items.length) return null;
          return <details key={group} name="catalog-section">
            <summary>{ui.productCategories[i] || group} <span>({items.length})</span></summary>
            <ul>{items.map(p => <li key={p.slug}><Link prefetch={false} href={"/" + current + "/products/" + p.slug}>{getLocalizedProductTitle(p,current)}</Link></li>)}</ul>
          </details>;
        })}
      </section>}
  </InnerPage>;
}
