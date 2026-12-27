import { reading } from "@/components/ReaderEdition";
import { connection } from "next/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NewsDetailView } from "@/components/NewsDetailView";
import { getNewsCategories, getNewsPost, getNewsPosts, newsPosts } from "@/data/contentHub";
import { getArticleDocument } from "@/lib/articleDocument";
import { defaultLocale, isLocale, locales, localizedPageAlternates, type Locale } from "@/lib/i18n";
import { assessNewsContent } from "@/lib/newsContentPolicy";
import { absoluteUrl } from "@/lib/seo";
import { pageTitleForTemplate } from "@/lib/seoTitle";
import { brandedImageUrl } from "@/lib/brandedImage";

type NewsPageProps = { params: Promise<{ locale: string; slug: string }> };
export function generateStaticParams() { return locales.flatMap((locale) => newsPosts.map((post) => ({ locale, slug: post.slug }))); }

export async function generateMetadata({ params }: NewsPageProps): Promise<Metadata> {
  await connection();
  const { locale: rawLocale, slug } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  const post = await getNewsPost(slug);
  if (!post) return {};
  const document: any = getArticleDocument(post);
  const visibility = assessNewsContent(post);
  const indexable = locale === defaultLocale && visibility.indexable;
  const local=reading(locale,post);
  const sourceTitle = local?.title || document.seo.metaTitle || document.title;
  const title = pageTitleForTemplate(sourceTitle);
  const description = local?.excerpt || document.seo.metaDescription || document.summary;
  const image = brandedImageUrl(document.seo.ogImageAssetId || document.heroImage?.assetId || post.coverImage || "");
  return { title, description, robots: indexable ? { index: true, follow: true } : { index: false, follow: true }, alternates: indexable ? localizedPageAlternates(locale, "/news/" + post.slug) : { canonical: "/" + locale + "/news/" + post.slug }, openGraph: { title: local?.title || document.seo.ogTitle || sourceTitle, description: local?.excerpt || document.seo.ogDescription || description, url: absoluteUrl(`/${locale}/news/${post.slug}`), ...(image ? { images: [absoluteUrl(image)] } : {}), type: "article" }, twitter: { title: local?.title || document.seo.ogTitle || sourceTitle, description: local?.excerpt || document.seo.ogDescription || description, ...(image ? { images: [absoluteUrl(image)] } : {}) } };
}

export default async function LocalizedNewsDetailPage({ params }: NewsPageProps) {
  await connection();
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;
  const [post, posts, categories] = await Promise.all([getNewsPost(slug), getNewsPosts({cards:true}), getNewsCategories()]);
  if (!post) notFound();
  return <NewsDetailView post={post} posts={posts} categories={categories} locale={locale} visualVariant="interior" />;
}
