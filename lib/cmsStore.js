import { cache } from "react";
import fs from "node:fs/promises";
import path from "node:path";
import pg from "pg";
import cmsFallbackItems from "../data/cmsFallback.json" with { type: "json" };
import { databasePoolMax, databaseSsl, databaseUrl, withDatabaseRetry } from "./databaseUrl.js";
import { cachePublicDatabaseRead, invalidatePublicDatabaseRead } from "./publicDatabaseCache.js";
import { markSitemapDirty } from "./sitemap/storage.js";
import { sanitizeArticleContent } from "./articleContent.js";
import { createArticleDocumentFromLegacy, normalizeArticleDocument, publicArticlePayload } from "./articleDocument.js";

const { Pool } = pg;

const DATA_DIR = process.env.VERCEL ? path.join("/tmp", "cowinmagnet-cms") : path.join(process.cwd(), ".data");
const CMS_FILE = !process.env.VERCEL && process.env.LOCAL_CMS_PREVIEW === "1" && process.env.LOCAL_CMS_FIXTURE || path.join(DATA_DIR, "cms-items.json");
const CMS_DB_CONNECTION_TIMEOUT_MS = Number(process.env.CMS_DB_CONNECTION_TIMEOUT_MS || 5000);
const CMS_DB_STATEMENT_TIMEOUT_MS = Number(process.env.CMS_DB_STATEMENT_TIMEOUT_MS || 15000);
const CMS_DB_QUERY_TIMEOUT_MS = Number(process.env.CMS_DB_QUERY_TIMEOUT_MS || 15000);
const CMS_DB_READ_TIMEOUT_MS = Number(process.env.CMS_DB_READ_TIMEOUT_MS || 8000);
const CMS_READ_CACHE_MS = Math.max(0, Number(process.env.CMS_READ_CACHE_MS || 30000));

let pool;
let schemaPromise;
const cmsReadCache = new Map();
const publicReads = new Map();
const lastPublic = new Map();

function invalidateCmsReadCache(type) {
  for (const k of lastPublic.keys()) if (k.startsWith(type + ":")) lastPublic.delete(k);
  for (const key of cmsReadCache.keys()) {
    if (key.startsWith(`${type}:`)) cmsReadCache.delete(key);
  }
}

function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL);
}

function getPool() {
  if (!isDatabaseConfigured()) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: databaseUrl(),
      ssl: databaseSsl(),
      max: databasePoolMax(),
      connectionTimeoutMillis: CMS_DB_CONNECTION_TIMEOUT_MS,
      idleTimeoutMillis: 10000,
      statement_timeout: CMS_DB_STATEMENT_TIMEOUT_MS,
      query_timeout: CMS_DB_QUERY_TIMEOUT_MS
    });
  }
  return pool;
}

async function ensureSchema() {
  const db = getPool();
  if (!db) return;
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await db.query(`
        CREATE TABLE IF NOT EXISTS cms_items (
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          slug TEXT NOT NULL,
          title TEXT NOT NULL,
          category_id TEXT,
          category_title TEXT,
          payload JSONB NOT NULL,
          published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      await db.query("CREATE UNIQUE INDEX IF NOT EXISTS cms_items_type_slug_idx ON cms_items (type, slug)");
      await db.query("CREATE INDEX IF NOT EXISTS cms_items_type_date_idx ON cms_items (type, published_at DESC)");
    })().catch((error) => {
      schemaPromise = null;
      throw error;
    });
  }
  return schemaPromise;
}

async function notifySitemapChange(item, action) {
  invalidateCmsReadCache(item.type);
  invalidatePublicDatabaseRead(`cms-${item.type}`);
  try {
    if (item.type !== "quality-review") await markSitemapDirty({ type: item.type, slug: item.slug, action });
  } catch (error) {
    console.warn("[cmsStore] Sitemap dirty marker failed", {
      type: item.type,
      slug: item.slug,
      action,
      message: error?.message || String(error)
    });
  }
}

async function readFileItems() {
  try {
    const text = await fs.readFile(CMS_FILE, "utf8");
    const data = JSON.parse(text);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function readBundledFallbackItems(type) {
  return Array.isArray(cmsFallbackItems) ? cmsFallbackItems.filter((item) => item.type === type) : [];
}

async function writeFileItems(items) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CMS_FILE, JSON.stringify(items, null, 2), "utf8");
}

export function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function parseLines(value = "") {
  return String(value)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseSpecifications(value = "") {
  return parseLines(value).map((line) => {
    const parts = line.split(/[:：]/);
    if (parts.length < 2) return ["Specification", line.trim()];
    return [parts.shift().trim(), parts.join(":").trim()];
  });
}

export function textToSections(value = "") {
  const content = sanitizeArticleContent(value);
  const blocks = content.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  // Legacy admin callers still receive sections, but orphan paragraphs are never promoted to fake headings.
  return blocks.length ? [{ heading: "Overview", body: blocks.join("\n\n") }] : [];
}

export async function fileToDataUrl(file) {
  if (!file || !file.size) return "";
  const bytes = Buffer.from(await file.arrayBuffer());
  const mimeType = file.type || "image/jpeg";
  return `data:${mimeType};base64,${bytes.toString("base64")}`;
}

export async function saveCmsItem(item) {
  const now = new Date().toISOString();
  const privateProductFields = item.type === "product"
    ? { sourceUrls: undefined, sourceSite: undefined, factualSources: undefined, supplierConfirmation: undefined, factStatus: undefined, proposedFacts: undefined }
    : {};
  const articleDocument = ["news", "blog"].includes(item.type)
    ? publicArticlePayload(item.articleDocument ? normalizeArticleDocument(item.articleDocument) : createArticleDocumentFromLegacy(item))
    : undefined;
  const privateArticleFields = ["news", "blog"].includes(item.type)
    ? { prompt: undefined, sourceClaims: undefined, internalLinkPlan: undefined, seoFields: undefined, cmsChecklist: undefined, evidenceFiles: undefined, authoringNotes: undefined, llmCommentary: undefined, qaNotes: undefined, reviewNotes: undefined, workflow: undefined }
    : {};
  const normalized = {
    ...item,
    ...privateProductFields,
    ...privateArticleFields,
    ...(articleDocument ? {
      articleDocument,
      title: articleDocument.title || item.title,
      excerpt: articleDocument.summary || item.excerpt,
      seoTitle: articleDocument.seo.metaTitle || item.seoTitle,
      seoDescription: articleDocument.seo.metaDescription || item.seoDescription,
      contentType: articleDocument.contentType
    } : {}),
    id: item.id || `${item.type}-${item.slug}`,
    status: item.status || "published",
    createdAt: item.createdAt || now,
    updatedAt: now
  };
  invalidateCmsReadCache(normalized.type);

  const db = getPool();
  if (db) {
    await ensureSchema();
    await db.query(
      `
        INSERT INTO cms_items (id, type, slug, title, category_id, category_title, payload, published_at, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (type, slug) DO UPDATE SET
          title = EXCLUDED.title,
          category_id = EXCLUDED.category_id,
          category_title = EXCLUDED.category_title,
          payload = EXCLUDED.payload,
          published_at = EXCLUDED.published_at,
          updated_at = EXCLUDED.updated_at
      `,
      [
        normalized.id,
        normalized.type,
        normalized.slug,
        normalized.title,
        normalized.categoryId || "",
        normalized.categoryTitle || "",
        normalized,
        normalized.publishedAt || now,
        normalized.createdAt,
        normalized.updatedAt
      ]
    );
    await notifySitemapChange(normalized, "save");
    return normalized;
  }

  const items = await readFileItems();
  const nextItems = items.filter((existing) => !(existing.type === normalized.type && existing.slug === normalized.slug));
  nextItems.push(normalized);
  await writeFileItems(nextItems);
  await notifySitemapChange(normalized, "save");
  return normalized;
}

export async function getCmsItemBySlug(type, slug, { includeInactive = false } = {}) {
  if (isDatabaseConfigured()) {
    const records = await readDatabaseItems(type, includeInactive, slug);
    return records[0] || null;
  }
  const items = await getCmsItems(type, { includeInactive });
  return items.find((item) => item.slug === slug) || null;
}

function visibleItems(items, includeInactive) {
  return includeInactive ? items : items.filter((item) => !["offline", "draft", "archived", "private", "deleted"].includes(item.status) && !item.archived);
}

async function withTimeout(promise, timeoutMs, label) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeoutMs}ms`)), timeoutMs);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}

// Preserve the full policy evidence for ambiguous articles. Ordinary list reads
// carry only metadata, plus the marker used by the revision-bound field editions.
function projection(type, cards) {
  if (!cards) return "payload";
  if (type === "product") return "payload - ARRAY['articleDocument','content','history','research','rawHtml','attachments']";
  return `CASE
    WHEN payload::text ~* 'AI Citation Ready Summary|Mid-Article CTA|Button:|##[[:space:]]*CTA|Why It Matters|Industry Perspective|Brand/Product Connection|Buyer Questions|This article is not a repost|Cowinmagnet reviews' THEN payload
    ELSE (payload - ARRAY['content','articleDocument','sections','blocks','body','html','rawHtml','markdown','sources','translations','analysis','history','faq','faqs'])
      || jsonb_build_object('content', CASE WHEN payload->>'content' ~* 'this article' THEN 'This article' ELSE '' END,
         'articleDocument',jsonb_build_object('status',payload#>>'{articleDocument,status}'))
    END`;
}

async function readDatabaseItems(type, includeInactive, slug = null, cards = false) {
  const db = getPool();
  if (!db) return null;

  const result = await db.query(
    `
      SELECT ${projection(type, cards)} AS payload
      FROM cms_items
      WHERE type = $1
        AND ($3::text IS NULL OR slug = $3)
        AND ($2::boolean OR (COALESCE(payload->>'status', 'published') NOT IN ('offline', 'draft', 'archived','private','deleted')
          AND coalesce(payload->>'archived','false') <> 'true'))
      ORDER BY published_at DESC, created_at DESC
    `,
    [type, includeInactive, slug]
  );
  return result.rows.map((row) => row.payload);
}

// Limit process-local readers and last successful data. Never cache an error as
// an empty catalogue, or reuse a response across revisions or content types.
export const getPublicCmsCards = cache(async function getPublicCmsCards(type, slug = null) {
  if (!isDatabaseConfigured()) {
    const all = await getCmsItems(type);
    return slug ? all.filter(row => row.slug === slug) : all;
  }
  const id = type + ":" + (slug ? "one:" + slug : "cards");
  if (!publicReads.has(id)) {
    if (publicReads.size >= 240) publicReads.delete(publicReads.keys().next().value);
    publicReads.set(id, cachePublicDatabaseRead("cms-" + type, async () => {
      const records = await withTimeout(withDatabaseRetry(() => readDatabaseItems(type, false, slug, !slug),
        { attempts: 2, delayMs: 120 }), CMS_DB_READ_TIMEOUT_MS, "CMS " + type);
      return visibleItems(records, false);
    }, id));
  }
  try {
    const rows = await publicReads.get(id)();
    if (lastPublic.size >= 180) lastPublic.delete(lastPublic.keys().next().value);
    lastPublic.set(id, { rows, time: Date.now() });
    return rows;
  } catch (error) {
    const saved = lastPublic.get(id);
    if (!saved || Date.now() - saved.time > 90_000) throw error;
    console.warn("[cms] last published read", { type, reason: error?.name });
    return visibleItems(saved.rows, false);
  }
});

const cachedPublicCms = new Map(["product", "news", "blog"].map((type) => [
  type,
  cachePublicDatabaseRead(`cms-${type}`, () => getCmsItems(type, { requireDatabase: true }))
]));

export async function getPublicCmsItems(type) {
  const cached = cachedPublicCms.get(type);
  if (cached && isDatabaseConfigured()) {
    try {
      return await cached();
    } catch (error) {
      console.warn(`[cmsStore] Public cache read failed for ${type}`, { name: error?.name });
      throw error;
    }
  }
  return getCmsItems(type);
}

export async function getCmsItems(type, { includeInactive = false, requireDatabase = false } = {}) {
  const cacheKey = `${type}:${includeInactive ? "all" : "public"}:${requireDatabase ? "database" : "fallback"}`;
  const cached = cmsReadCache.get(cacheKey);
  if (cached?.value && cached.expiresAt > Date.now()) return cached.value;
  if (cached?.promise) return cached.promise;

  const promise = loadCmsItems(type, includeInactive, requireDatabase);
  cmsReadCache.set(cacheKey, { promise });
  try {
    const value = await promise;
    if (cmsReadCache.get(cacheKey)?.promise === promise) {
      cmsReadCache.set(cacheKey, { value, expiresAt: Date.now() + CMS_READ_CACHE_MS });
    }
    return value;
  } catch (error) {
    if (cmsReadCache.get(cacheKey)?.promise === promise) cmsReadCache.delete(cacheKey);
    throw error;
  }
}

async function loadCmsItems(type, includeInactive, requireDatabase) {
  if (getPool()) {
    try {
      const databaseItems = await withTimeout(
        withDatabaseRetry(() => readDatabaseItems(type, includeInactive), { attempts: 2, delayMs: 120 }),
        CMS_DB_READ_TIMEOUT_MS,
        `cms_items ${type} read`
      );
      return visibleItems(databaseItems || [], includeInactive);
    } catch (error) {
      if (requireDatabase) throw error;
      console.warn(`[cmsStore] Falling back to local CMS items for ${type}: ${error?.message || error}`);
    }
  }

  if (requireDatabase) throw new Error("Content database is unavailable");

  const items = await readFileItems();
  const localItems = items.filter((item) => item.type === type);
  const fallbackItems = localItems.length ? localItems : readBundledFallbackItems(type);
  return visibleItems(fallbackItems, includeInactive)
    .sort((a, b) => new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt));
}

export async function updateCmsItemStatus(type, slug, status) {
  invalidateCmsReadCache(type);
  const db = getPool();
  if (db) {
    await ensureSchema();
    await db.query(
      `
        UPDATE cms_items
        SET payload = jsonb_set(payload, '{status}', to_jsonb($3::text), true),
            updated_at = NOW()
        WHERE type = $1 AND slug = $2
      `,
      [type, slug, status]
    );
    await notifySitemapChange({ type, slug }, status);
    return;
  }

  const items = await readFileItems();
  const nextItems = items.map((item) =>
    item.type === type && item.slug === slug ? { ...item, status, updatedAt: new Date().toISOString() } : item
  );
  await writeFileItems(nextItems);
  await notifySitemapChange({ type, slug }, status);
}

export async function updateCmsItemPublicationStatus(type, slug, { status, editorialStatus }) {
  invalidateCmsReadCache(type);
  const db = getPool();
  if (db) {
    await ensureSchema();
    await db.query(
      `
        UPDATE cms_items
        SET payload = jsonb_set(
              jsonb_set(payload, '{status}', to_jsonb($3::text), true),
              '{editorialStatus}', to_jsonb($4::text), true
            ),
            updated_at = NOW()
        WHERE type = $1 AND slug = $2
      `,
      [type, slug, status, editorialStatus]
    );
    await notifySitemapChange({ type, slug }, status);
    return;
  }

  const items = await readFileItems();
  const nextItems = items.map((item) =>
    item.type === type && item.slug === slug
      ? { ...item, status, editorialStatus, updatedAt: new Date().toISOString() }
      : item
  );
  await writeFileItems(nextItems);
  await notifySitemapChange({ type, slug }, status);
}

export async function deleteCmsItem(type, slug) {
  invalidateCmsReadCache(type);
  const db = getPool();
  if (db) {
    await ensureSchema();
    await db.query("DELETE FROM cms_items WHERE type = $1 AND slug = $2", [type, slug]);
    await notifySitemapChange({ type, slug }, "delete");
    return;
  }

  const items = await readFileItems();
  await writeFileItems(items.filter((item) => !(item.type === type && item.slug === slug)));
  await notifySitemapChange({ type, slug }, "delete");
}

export async function getCmsProductCategories(staticCategories = []) {
  const products = await getCmsItems("product");
  const map = new Map(staticCategories.map((category) => [category.id, { ...category, products: [...category.products] }]));

  products.forEach((product) => {
    const categoryId = product.categoryId || "uploaded-products";
    if (!map.has(categoryId)) {
      map.set(categoryId, {
        id: categoryId,
        title: product.categoryTitle || "Uploaded Products",
        description: product.categoryDescription || "Products uploaded from the Cowinmagnet admin backend.",
        products: []
      });
    }
    const category = map.get(categoryId);
    category.products.push(product);
  });

  return [...map.values()];
}

export function cmsStorageMode() {
  return isDatabaseConfigured() ? "database" : "local-file";
}

// Local preview is opt-in. Hosted admin must always surface database outages.
export function adminReadOptions() {
  const fixture = process.env.LOCAL_CMS_PREVIEW === "1" && !process.env.VERCEL && !isDatabaseConfigured();
  return { includeInactive: true, requireDatabase: !fixture };
}
