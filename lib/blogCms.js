import { fieldEdition } from "@/lib/fieldEdition";
import { blogPosts as staticBlogPosts } from "@/data/blogs";
import { getCmsItems, getPublicCmsItems, getPublicCmsCards } from "@/lib/cmsStore";
import { isIndexableBlog } from "@/lib/blogContentPolicy";

const DEFAULT_BLOG_IMAGE = "/images/generated/recycling-application-cowinmagnet.png";

export function normalizeBlogPost(post) {
  const slug = post.slug || "";
  const title = post.title || post.h1 || "Cowin Magnet Blog";
  const publishedAt = String(post.publishedAt || post.createdAt || new Date().toISOString()).slice(0, 10);
  const updatedAt = String(post.updatedAt || post.publishedAt || publishedAt).slice(0, 10);

  return {
    slug,
    title,
    seoTitle: post.seoTitle || title,
    metaDescription: post.metaDescription || post.seoDescription || post.excerpt || "",
    h1: post.h1 || title,
    category: post.category || post.categoryTitle || "Selection Guide",
    keywords: Array.isArray(post.keywords) ? post.keywords : Array.isArray(post.tags) ? post.tags : [],
    excerpt: post.excerpt || "",
    readingTime: Number(post.readingTime || 8),
    publishedAt,
    updatedAt,
    image: post.image || post.coverImage || DEFAULT_BLOG_IMAGE,
    content: post.content || "",
    status: post.status || "published",
    seoIndexable: post.seoIndexable,
    noindex: post.noindex === true,
    robots: post.robots || "",
    revision: post.revision || post.updatedAt || "",
    articleDocument: post.articleDocument || null
  };
}

export async function getCmsBlogPosts({ includeInactive = false, cards = false } = {}) {
  const items = includeInactive ? await getCmsItems("blog", { includeInactive }) : cards ? await getPublicCmsCards("blog") : await getPublicCmsItems("blog");
  return items.map(normalizeBlogPost);
}

export async function getBlogPostsWithCms({ includeInactive = false, cards = false } = {}) {
  const cmsPosts = await getCmsBlogPosts({ includeInactive, cards });
  const merged = new Map();

  for (const post of [...cmsPosts, ...staticBlogPosts]) {
    if (!post.slug || merged.has(post.slug)) continue;
    const normalized = normalizeBlogPost(post);
    merged.set(post.slug, !includeInactive && isIndexableBlog(normalized) ? fieldEdition(normalized) : normalized);
  }

  return [...merged.values()].sort((a, b) => {
    const dateDiff = new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    return dateDiff || a.title.localeCompare(b.title);
  });
}

export async function getPublicBlogPostsWithCms(options = {}) {
  const posts = await getBlogPostsWithCms(options);
  return posts.filter(isIndexableBlog);
}

export async function getBlogPostWithCms(slug) {
  const [uploaded] = await getPublicCmsCards("blog", slug);
  const row = uploaded || staticBlogPosts.find(post => post.slug === slug);
  if (!row) return undefined;
  const normalized = normalizeBlogPost(row);
  return isIndexableBlog(normalized) ? fieldEdition(normalized) : normalized;
}
