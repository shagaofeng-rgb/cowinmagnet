import { applications } from "@/data/applications";
import { getPublicBlogPostsWithCms } from "@/lib/blogCms";
import { getNewsPosts } from "@/data/contentHub";
import { requireAdminApi } from "@/lib/adminApi";
import { cmsStorageMode, getPublicCmsCards } from "@/lib/cmsStore";
import { products } from "@/data/products";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const unauthorized = await requireAdminApi();
  if (unauthorized) return unauthorized;

  const [uploaded, news, guides] = await Promise.allSettled([
    getPublicCmsCards("product"),
    getNewsPosts({cards:true}),
    getPublicBlogPostsWithCms({cards:true})
  ]);
  return Response.json({
    products: uploaded.status === "fulfilled" ? new Set([...products, ...uploaded.value].map(p => p.slug)).size : null,
    blogPosts: guides.status === "fulfilled" ? guides.value.length : null,
    newsPosts: news.status === "fulfilled" ? news.value.length : null,
    applications: applications.length,
    cmsStorageMode: cmsStorageMode()
  }, { headers: { "Cache-Control": "no-store" } });
}
