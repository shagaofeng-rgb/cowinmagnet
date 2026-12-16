import { getCmsItems } from "@/lib/cmsStore";
import { getProductsWithCms } from "@/lib/productCms";
import { getNewsPosts } from "@/data/contentHub";
import { getPublicBlogPostsWithCms } from "@/lib/blogCms";
import { getProductDetailProfile, getProductDisplayName, productSeoTitle, productSeoDescription } from "@/data/productDetailProfiles";
import { cleanProductSpecs, getProductInquiryModel } from "@/lib/productDisplay";
import { technicalRecords } from "@/lib/technicalRecords";
import { editorialReview } from "@/lib/editorialReview";
import { localizedPageAlternates } from "@/lib/i18n";
import { assessNewsContent } from "@/lib/newsContentPolicy";
import { getProductSearchLanding } from "@/data/productSearchLandings";
import { isIndexableBlog } from "@/lib/blogContentPolicy";
import { site } from "@/data/site";

export async function qualityRows(tab) {
  if(tab==="history") {
    const rows=await getCmsItems("quality-review",{includeInactive:true,requireDatabase:!!process.env.DATABASE_URL});
    return rows.map(item=>({title:item.title,slug:item.slug,summary:item.kind,notes:item.notes || [],record:item,stamp:item.createdAt}));
  }
  if(tab==="articles"){
    const [blog,news,rawBlog,rawNews]=await Promise.all([getPublicBlogPostsWithCms(),getNewsPosts(),...["blog","news"].map(type=>getCmsItems(type,{includeInactive:true,requireDatabase:!!process.env.DATABASE_URL}))]);
    return [["blog",blog,rawBlog],["news",news,rawNews]].flatMap(([kind,publicItems,raw])=>{
      const all = new Map([...raw,...publicItems].map(post=>[post.slug,post]));
      const peers=[...all.values()];
      return peers.map(post=>{
        const path="/"+kind+"/"+post.slug;
        const check=editorialReview(post,peers);
        const visible=kind==="news"?assessNewsContent(post).indexable:isIndexableBlog(post);
        const url=site.url+"/en"+path;
        return {title:post.title,slug:post.slug,summary:post.scheduledFor?"定时草稿 "+post.scheduledFor:post.status==="draft"?"草稿":visible?"允许索引":"不索引",url,seoTitle:post.seoTitle||post.title,description:post.metaDescription||post.seoDescription||post.excerpt,
          image:post.coverImage||post.image, schema:kind==="blog"?"Article":"NewsArticle",notes:check.issues,guide:check.related,linkCount:(post.content?.match(/\]\(\//g)||[]).length,stamp:post.updatedAt,source:post.source||post.sources?.[0]?.url,visible, alternates:visible?"en / x-default":"—"};
      });
    });
  }
  const products=await getProductsWithCms();
  return products.map(item=>{
    const path="/products/"+item.slug;
    const profile=getProductDetailProfile(item);
    const model=getProductInquiryModel(item);
    const landing=getProductSearchLanding(item.slug,"en");
    const records=technicalRecords(item,model,cleanProductSpecs(item.specs),profile.technicalFields);
    return {title:getProductDisplayName(item),slug:item.slug,summary:model||"型号待确认",category:item.category,model,url:site.url+"/en"+path,
      seoTitle:landing?.title||productSeoTitle(item),description:landing?.summary||productSeoDescription(item),schema:"ItemPage",alternates:Object.keys(localizedPageAlternates("en",path).languages||{}).join(" / "),image:item.image,notes:records.pending,fields:records.rows,table:records.table?.columns||[],visible:true};
  });
}
