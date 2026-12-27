import { applications } from "../../data/applications.ts";
import { blogPosts as staticBlogPosts } from "../../data/blogs.ts";
import { newsPosts as staticNewsPosts } from "../../data/contentHub.js";
import { generatedNewsPosts as legacyNewsPosts } from "../../data/generatedNews.js";
import { products as staticProducts } from "../../data/products.ts";
import staticDates from "../../data/sitemapStaticDates.json" with { type: "json" };
import { getCmsItems } from "../cmsStore.js";
import { isIndexableNews } from "../newsContentPolicy.js";
import { isIndexableBlog } from "../blogContentPolicy.js";
import { canonicalEntries as createCanonicalEntries, isPublicSitemapContent } from "./core.js";
import { productCategoryPages } from "../productCategories.js";

import { localesForIndexablePath } from "../localeIndexing.js";
export const SITEMAP_SITE_URL = "https://www.cowinmagnet.com";

export const editorialRevision = [...staticNewsPosts, ...legacyNewsPosts, ...staticBlogPosts]
  .map(post => [post.slug, post.updatedAt || post.publishedAt, post.status, post.seoIndexable].join(":"))
  .sort().join("|").split("").reduce((value, c) => (Math.imul(31, value) + c.charCodeAt(0)) >>> 0, 0).toString(36);

const STATIC_ROUTES = [
  "/",
  "/products",
  "/industries",
  "/blog",
  "/news",
  "/about",
  "/factory",
  "/projects",
  "/contact",
  "/request-quote",
  "/engineering",
  "/editorial-policy",
  "/privacy-policy",
  "/terms"
];

function dateValue(...values) {
  for (const value of values) {
    const date = new Date(value || "");
    if (!Number.isNaN(date.getTime())) return date.toISOString().slice(0, 10);
  }
  return "";
}

export function canonicalEntries(path, lastmod, siteUrl) {
  return createCanonicalEntries(path, lastmod, siteUrl, localesForIndexablePath(path));
}

function dedupeBySlug(items) {
  const map = new Map();
  for (const item of items) {
    if (!item?.slug || map.has(item.slug) || !isPublicSitemapContent(item)) continue;
    map.set(item.slug, item);
  }
  return [...map.values()];
}

function latest(items, fallback) {
  return items.reduce((value, item) => {
    const itemDate = dateValue(item.updatedAt, item.publishedAt, item.createdAt, fallback);
    return itemDate > value ? itemDate : value;
  }, dateValue(fallback));
}

export async function collectSitemapSections({ siteUrl = SITEMAP_SITE_URL } = {}) {
  const [cmsProducts, cmsBlogs, cmsNews] = await Promise.all([
    getCmsItems("product", {requireDatabase: Boolean(process.env.DATABASE_URL)}),
    getCmsItems("blog", {requireDatabase: Boolean(process.env.DATABASE_URL)}),
    getCmsItems("news", {requireDatabase: Boolean(process.env.DATABASE_URL)})
  ]);

  const products = dedupeBySlug([
    ...cmsProducts,
    ...staticProducts.map((product) => ({ ...product, status: "published", updatedAt: staticDates.products }))
  ]);
  const blogs = dedupeBySlug([...cmsBlogs, ...staticBlogPosts].filter(isIndexableBlog));
  const legacyNews = legacyNewsPosts.filter((post) => post.quality?.passed !== false && isIndexableNews(post));
  const news = dedupeBySlug([...cmsNews, ...legacyNews, ...staticNewsPosts].filter(isIndexableNews));
  const publicApplications = applications.filter(isPublicSitemapContent);

  const productLastmod = latest(products, staticDates.products);
  const blogLastmod = latest(blogs, staticDates.posts);
  const newsLastmod = latest(news, staticDates.posts);
  const categoryLastmod = latest(publicApplications, staticDates.categories);

  const pageDates = {
    "/products": productLastmod,
    "/industries": categoryLastmod,
    "/blog": blogLastmod,
    "/news": newsLastmod,
    "/editorial-policy": staticDates.legal || staticDates.pages
  };
  const publicStaticRoutes = STATIC_ROUTES.filter((route) => route !== "/blog" || blogs.length > 0);
  const pages = publicStaticRoutes.flatMap((route) => canonicalEntries(route, pageDates[route] || staticDates.pages, siteUrl));
  const productEntries = products.flatMap((product) =>
    canonicalEntries(`/products/${encodeURIComponent(product.slug)}`, dateValue(product.updatedAt, product.publishedAt, product.createdAt, staticDates.products), siteUrl)
  );

  const industrySlugs = new Map();
  for (const application of publicApplications) {
    if (application.industrySlug && !industrySlugs.has(application.industrySlug)) industrySlugs.set(application.industrySlug, application);
  }
  const categoryEntries = [
    ...productCategoryPages.flatMap((category) =>
      canonicalEntries(`/products/${encodeURIComponent(category.slug)}`, productLastmod, siteUrl)
    ),
    ...[...industrySlugs.entries()].flatMap(([slug, application]) =>
      canonicalEntries(`/industries/${encodeURIComponent(slug)}`, dateValue(application.updatedAt, staticDates.categories), siteUrl)
    )
  ];
  const postEntries = [
    ...blogs.flatMap((post) =>
      canonicalEntries(`/blog/${encodeURIComponent(post.slug)}`, dateValue(post.updatedAt, post.publishedAt, post.createdAt, staticDates.posts), siteUrl)
    ),
    ...news.flatMap((post) =>
      canonicalEntries(`/news/${encodeURIComponent(post.slug)}`, dateValue(post.updatedAt, post.publishedAt, post.createdAt, staticDates.posts), siteUrl)
    )
  ];

  return { pages, products: productEntries, categories: categoryEntries, posts: postEntries };
}
