import { editorialReview } from "../../lib/editorialReview.js";

// This worker is for an editor's explicitly dated, locally stored draft only.
// It has no crawler, webhook, email, sitemap submission or remote DB access.
export function due(item, now = Date.now()) {
  return item.type === "news" && item.status === "draft" && item.scheduledFor &&
    item.scheduledFor === item.publishedAt &&
    Date.parse(item.scheduledFor + "T00:00:00+08:00") <= now &&
    !editorialReview(item).blocking.length;
}

export async function releaseLocalDrafts() {
  if (process.env.NODE_ENV !== "development" || process.env.LOCAL_MANUAL_NEWS !== "1" ||
      ["VERCEL","DATABASE_URL","DATABASE_URL_UNPOOLED","POSTGRES_URL","POSTGRES_URL_NON_POOLING"].some(k=>process.env[k])) {
    return {enabled:false};
  }
  const {getCmsItems, saveCmsItem, cmsStorageMode} = await import("../../lib/cmsStore.js");
  if (cmsStorageMode() !== "local-file") throw new Error("Expected a local file store");
  const items = await getCmsItems("news", {includeInactive:true});
  let released = 0;
  for (const item of items) {
    if (!due(item)) continue;
    await saveCmsItem({...item,status:"published",scheduledFor:""});
    released++;
  }
  return {enabled:true,released};
}
