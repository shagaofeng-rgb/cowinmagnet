import { readInquiryConversions } from "./inquiryStore.js";
import { isAutomated, pairDurations, meanDuration } from "./analyticsQuality.js";
import fs from "node:fs/promises";
import path from "node:path";
import {
  appendDatabaseEvent,
  countDatabaseAnalyticsEvents,
  isDatabaseConfigured,
  readDatabaseAnalyticsSnapshot,
  readDatabaseEvents,
  readDatabaseVisitorJourney,
  readDatabaseVisitorHistory,
  writeDatabaseAnalyticsSnapshot
} from "@/lib/analyticsDatabase";
import { getLiveSearchConsoleSnapshot } from "@/lib/searchConsoleClient";
import { attributionToUtm, classifyTraffic } from "@/lib/trafficAttribution";
import { beijingDateKeys } from "@/lib/adminDateRange";
import { adminVisitorCode } from "@/lib/adminVisitorCode";

const DATA_DIR = process.env.VERCEL ? path.join("/tmp", "cowinmagnet-analytics") : path.join(process.cwd(), ".data");
const EVENT_FILE = path.join(DATA_DIR, "analytics-events.jsonl");
const SNAPSHOT_CACHE_TTL_MS = Number(process.env.ADMIN_ANALYTICS_CACHE_TTL_MS || 2 * 60 * 1000);
const PERSISTENT_SNAPSHOT_TTL_MS = Number(process.env.ADMIN_ANALYTICS_SNAPSHOT_TTL_MS || 10 * 60 * 1000);
const ANALYTICS_SNAPSHOT_EVENT_LIMIT = Math.max(
  1000,
  Number(process.env.ADMIN_ANALYTICS_SNAPSHOT_EVENT_LIMIT || 12000)
);
const ANALYTICS_QUALITY_VERSION = "customer-events-v6";
const snapshotCache = new Map();
const snapshotReads = new Map();
let lastAnalyticsDatabaseError = "";
const INTERNAL_ADMIN_COOKIE = "cowin_admin_session";
const NON_CUSTOMER_EVENT_TYPES = new Set(["outbound_link_click", "click_email", "click_phone"]);

function excludedIps() {
  return new Set(
    String(process.env.ANALYTICS_EXCLUDED_IPS || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
  );
}

function excludedVisitorIds() {
  return new Set(
    String(process.env.ANALYTICS_EXCLUDED_VISITOR_IDS || "")
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
  );
}

function hasExplicitTestMarker(event = {}) {
  const attribution = event.attribution?.sessionTouch || {};
  const values = [
    event.sourcePath,
    event.eventId,
    event.visitorId,
    event.sessionId,
    event.userAgent,
    attribution.source,
    attribution.medium,
    attribution.campaign,
    event.utm?.source,
    event.utm?.medium,
    event.utm?.campaign
  ].filter(Boolean).join(" ");
  return Boolean(event.isTest) || /\b(test|testing|monitor|automation)\b/i.test(values);
}

export function isCustomerAnalyticsEvent(event = {}) {
  if (!event || typeof event !== "object") return false;
  if (event.operatorTraffic || isAutomated(event) || hasExplicitTestMarker(event)) return false;
  if (event.visitorId && excludedVisitorIds().has(String(event.visitorId))) return false;
  if (event.ip && excludedIps().has(String(event.ip))) return false;
  return true;
}

function isCustomerJourneyEvent(event = {}) {
  return isCustomerAnalyticsEvent(event) && !NON_CUSTOMER_EVENT_TYPES.has(event.type);
}

function canUseFileAnalytics() {
  return !process.env.VERCEL;
}

export function getAnalyticsStorageMode() {
  if (isDatabaseConfigured()) return "database";
  if (!canUseFileAnalytics()) return "not-configured";
  return "local-file";
}

function publicDatabaseError(error) {
  const message = String(error?.message || error || "");
  if (/quota/i.test(message)) return "database quota exceeded";
  if (/timeout/i.test(message)) return "database timeout";
  if (!message) return "";
  return "database unavailable";
}

function safeJson(line) {
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

function normalizeClientIp(ip) {
  if (!ip) return "";
  const value = ip.split(",")[0].trim();
  return value;
}

function detectDevice(userAgent = "") {
  const ua = userAgent.toLowerCase();
  if (/ipad|tablet/.test(ua)) return "Tablet";
  if (/mobile|iphone|android/.test(ua)) return "Mobile";
  return "Desktop";
}

function detectBrowser(userAgent = "") {
  if (/edg/i.test(userAgent)) return "Edge";
  if (/chrome|crios/i.test(userAgent)) return "Chrome";
  if (/safari/i.test(userAgent) && !/chrome/i.test(userAgent)) return "Safari";
  if (/firefox/i.test(userAgent)) return "Firefox";
  return "Other";
}

function detectOs(userAgent = "") {
  if (/windows/i.test(userAgent)) return "Windows";
  if (/iphone|ipad|ios/i.test(userAgent)) return "iOS";
  if (/android/i.test(userAgent)) return "Android";
  if (/mac os|macintosh/i.test(userAgent)) return "macOS";
  if (/linux/i.test(userAgent)) return "Linux";
  return "Other";
}

function detectChannel(event) {
  if (event.attribution?.sessionTouch?.channel) return event.attribution.sessionTouch.channel;
  const utmSource = event.utm?.source || "";
  const utmMedium = event.utm?.medium || "";
  const referrer = event.referrer || "";
  if (utmSource) return utmMedium || `campaign:${utmSource}`;
  if (!referrer) return "Direct";
  if (isAiSearchReferrer(referrer)) return "AI Search";
  if (/google|bing|yahoo|duckduckgo|yandex|baidu/i.test(referrer)) return "Organic Search";
  if (/facebook|instagram|linkedin|youtube|tiktok/i.test(referrer)) return "Social";
  return "Referral";
}

function hostFromUrl(value = "") {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function isAiSearchReferrer(value = "") {
  const host = hostFromUrl(value).toLowerCase();
  return /(^|\.)((ai|search).*index|chatgpt|openai|perplexity|claude|gemini|copilot|you|phind)\./i.test(host);
}

function detectAiSearchPlatform(value = "") {
  const host = hostFromUrl(value).toLowerCase();
  if (!host) return "";
  if (/chatgpt|openai/.test(host)) return "ChatGPT";
  if (/perplexity/.test(host)) return "Perplexity";
  if (/claude/.test(host)) return "Claude";
  if (/gemini/.test(host)) return "Gemini";
  if (/copilot|bing\.com\/chat/.test(`${host} ${value.toLowerCase()}`)) return "Microsoft Copilot";
  if (/phind/.test(host)) return "Phind";
  if (/you\.com/.test(host)) return "You.com";
  if (/aisearchindex/.test(host)) return "AI Search Index";
  return "";
}

function detectSourcePlatform(event) {
  if (event.attribution?.sessionTouch?.platform) return event.attribution.sessionTouch.platform;
  const source = String(event.utm?.source || "").toLowerCase();
  const referrer = String(event.referrer || "").toLowerCase();
  const combined = `${source} ${referrer}`;
  const aiSearchPlatform = detectAiSearchPlatform(event.referrer || "");

  if (/google/.test(combined)) return "Google";
  if (/facebook|fb\.com/.test(combined)) return "Facebook";
  if (/instagram/.test(combined)) return "Instagram";
  if (/linkedin/.test(combined)) return "LinkedIn";
  if (/tiktok/.test(combined)) return "TikTok";
  if (/youtube|youtu\.be/.test(combined)) return "YouTube";
  if (/\bx\b|twitter/.test(combined)) return "X / Twitter";
  if (/bing/.test(combined)) return "Bing";
  if (/yahoo/.test(combined)) return "Yahoo";
  if (/duckduckgo/.test(combined)) return "DuckDuckGo";
  if (aiSearchPlatform) return aiSearchPlatform;
  if (event.utm?.source) return event.utm.source;
  if (event.referrer) return hostFromUrl(event.referrer) || "Referral";
  return "Direct entry";
}

function sourceDetail(event) {
  if (event.attribution?.sessionTouch?.source) {
    const touch = event.attribution.sessionTouch;
    return [
      `source=${touch.source}`,
      touch.medium ? `medium=${touch.medium}` : "",
      touch.campaign ? `campaign=${touch.campaign}` : "",
      touch.clickIdType ? `click_id=${touch.clickIdType}` : ""
    ].filter(Boolean).join(" / ");
  }
  if (event.utm?.source) {
    const parts = [
      `utm_source=${event.utm.source}`,
      event.utm.medium ? `utm_medium=${event.utm.medium}` : "",
      event.utm.campaign ? `utm_campaign=${event.utm.campaign}` : ""
    ].filter(Boolean);
    return parts.join(" / ");
  }
  return event.referrer ? hostFromUrl(event.referrer) || event.referrer : "No referrer or UTM";
}

function attributeEvent(event) {
  return {
    ...event,
    channel: detectChannel(event),
    sourcePlatform: detectSourcePlatform(event),
    sourceDetail: sourceDetail(event)
  };
}

function cleanStoredEvent(event) {
  if (!event || typeof event !== "object") return event;
  return {
    ...event,
    page: cleanPagePath(event.page || "/"),
    previousPage: event.previousPage ? cleanPagePath(event.previousPage) : ""
  };
}

const WHATSAPP_EVENT_TYPES = new Set(["click_whatsapp", "whatsapp_click"]);
const WHATSAPP_PLACEMENTS = new Set([
  "floating",
  "header",
  "mobile-menu",
  "footer-chat",
  "footer-social",
  "product-hero",
  "product-final-cta",
  "contact-page",
  "blog",
  "other"
]);

function normalizeWhatsAppContext(payload, eventType) {
  if (!WHATSAPP_EVENT_TYPES.has(eventType)) return undefined;
  const raw = payload?.whatsapp && typeof payload.whatsapp === "object" ? payload.whatsapp : {};
  const placement = String(raw.placement || "other").slice(0, 60);
  return {
    status: "clicked",
    placement: WHATSAPP_PLACEMENTS.has(placement) ? placement : "other",
    component: String(raw.component || "site-link").slice(0, 80),
    productSlug: String(raw.productSlug || "").slice(0, 160),
    productName: String(raw.productName || "").slice(0, 180),
    locale: String(raw.locale || "").slice(0, 20),
    clickId: String(raw.clickId || "").slice(0, 100)
  };
}

function getHeader(request, key) {
  return request.headers.get(key) || "";
}

function cleanPagePath(value = "/") {
  const raw = String(value || "/").slice(0, 300);
  try {
    const url = raw.startsWith("http") ? new URL(raw) : new URL(raw, "https://cowinmagnet.com");
    ["fbclid", "gclid", "gbraid", "wbraid", "msclkid", "ttclid", "li_fat_id"].forEach((key) =>
      url.searchParams.delete(key)
    );
    [...url.searchParams.keys()].forEach((key) => {
      if (key.startsWith("utm_")) url.searchParams.delete(key);
    });
    const query = url.searchParams.toString();
    return `${url.pathname}${query ? `?${query}` : ""}`.slice(0, 240) || "/";
  } catch {
    return raw.split("?")[0] || "/";
  }
}

export function normalizeAnalyticsEvent(payload, request) {
  const userAgent = getHeader(request, "user-agent");
  const now = new Date().toISOString();
  const currentUrl = payload.currentUrl || payload.page || request.url;
  const serverTouch = classifyTraffic({
    currentUrl,
    search: currentUrl.includes("?") ? currentUrl.split("?").slice(1).join("?") : "",
    referrer: payload.referrer || getHeader(request, "referer"),
    countryCode: getHeader(request, "x-vercel-ip-country") || "Unknown",
    locale: payload.sourceLanguage || ""
  });
  const attribution = payload.attribution && typeof payload.attribution === "object"
    ? {
        firstTouch: payload.attribution.firstTouch || serverTouch,
        lastTouch: payload.attribution.lastTouch || serverTouch,
        sessionTouch: payload.attribution.sessionTouch || serverTouch
      }
    : { firstTouch: serverTouch, lastTouch: serverTouch, sessionTouch: serverTouch };
  const eventType = String(payload.type || "page_view").slice(0, 80);
  const event = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    type: eventType,
    visitorId: String(payload.visitorId || "anonymous").slice(0, 80),
    sessionId: String(payload.sessionId || "session").slice(0, 80),
    page: cleanPagePath(payload.page || "/"),
    previousPage: payload.previousPage ? cleanPagePath(payload.previousPage) : "",
    pageTitle: String(payload.pageTitle || "").slice(0, 180),
    referrer: String(payload.referrer || "").slice(0, 240),
    outboundUrl: String(payload.outboundUrl || "").slice(0, 240),
    targetText: String(payload.targetText || "").slice(0, 120),
    scrollDepth: Number(payload.scrollDepth || 0),
    duration: Number(payload.duration || 0),
    utm: attributionToUtm(attribution.sessionTouch),
    attribution,
    eventId: String(payload.eventId || "").slice(0, 160),
    browser: detectBrowser(userAgent),
    os: detectOs(userAgent),
    device: payload.device || detectDevice(userAgent),
    userAgent: userAgent.slice(0, 360),
    ip: normalizeClientIp(getHeader(request, "x-forwarded-for") || getHeader(request, "x-real-ip")),
    country: getHeader(request, "x-vercel-ip-country") || "Unknown",
    region: getHeader(request, "x-vercel-ip-country-region") || "",
    city: getHeader(request, "x-vercel-ip-city") || "",
    clientTimestamp: payload.timestamp || "",
    isTest: payload.isTest === true,
    operatorTraffic: new RegExp(`(?:^|;\\s*)${INTERNAL_ADMIN_COOKIE}=`).test(getHeader(request, "cookie")),
    whatsapp: normalizeWhatsAppContext(payload, eventType),
    timestamp: now
  };
  event.channel = detectChannel(event);
  event.sourcePlatform = detectSourcePlatform(event);
  event.sourceDetail = sourceDetail(event);
  return event;
}

export async function appendAnalyticsEvent(event) {
  // Retain a single page-view signal for automation audits. Exclude operator and test traffic entirely.
  const automatedView = isAutomated(event) && event.type === "page_view" &&
    !hasExplicitTestMarker(event) && isCustomerAnalyticsEvent({ ...event, userAgent: "" });
  if (!isCustomerAnalyticsEvent(event) && !automatedView) {
    return { ok: true, storageMode: getAnalyticsStorageMode(), skipped: true };
  }
  if (isDatabaseConfigured()) {
    try {
      const saved = await appendDatabaseEvent(event);
      if (saved) {
        lastAnalyticsDatabaseError = "";
        return { ok: true, storageMode: "database", databaseStatus: "ok" };
      }
    } catch (error) {
      console.error("Database analytics write failed", error);
      lastAnalyticsDatabaseError = publicDatabaseError(error);
    }
  }

  if (!canUseFileAnalytics()) {
    return {
      ok: false,
      storageMode: isDatabaseConfigured() ? "database-unavailable" : "not-configured",
      databaseStatus: isDatabaseConfigured() ? "unavailable" : "not-configured",
      message: "Analytics storage is unavailable."
    };
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.appendFile(EVENT_FILE, `${JSON.stringify(event)}\n`, "utf8");
  return {
    ok: true,
    storageMode: isDatabaseConfigured() ? "database-unavailable-file-fallback" : getAnalyticsStorageMode(),
    databaseStatus: isDatabaseConfigured() ? "unavailable" : "not-configured",
    databaseError: lastAnalyticsDatabaseError
  };
}

export async function readAnalyticsEvents(options = {}) {
  if (isDatabaseConfigured()) {
    try {
      const events = await readDatabaseEvents(options);
      lastAnalyticsDatabaseError = "";
      return (events || []).filter(isCustomerAnalyticsEvent);
    } catch (error) {
      console.error("Database analytics read failed", error);
      lastAnalyticsDatabaseError = publicDatabaseError(error);
      throw error;
    }
  }

  if (!canUseFileAnalytics()) throw new Error("Analytics storage is not configured");

  try {
    const text = await fs.readFile(EVENT_FILE, "utf8");
    const events = text.split(/\r?\n/).map(safeJson).filter(Boolean);
    return events.filter(isCustomerAnalyticsEvent);
  } catch {
    return [];
  }
}

async function readVisitorHistoryEvents(options = {}) {
  const scopedVisitorIds = Array.isArray(options.visitorIds)
    ? new Set(options.visitorIds.filter(Boolean).map(String))
    : null;

  if (isDatabaseConfigured()) {
    try {
      const events = await readDatabaseVisitorHistory(options);
      lastAnalyticsDatabaseError = "";
      return events || [];
    } catch (error) {
      console.error("Database visitor history read failed", error);
      lastAnalyticsDatabaseError = publicDatabaseError(error);
      throw error;
    }
  }

  const events = await readAnalyticsEvents(options);
  return events
    .filter((event) => event.type === "page_view" && event.visitorId)
    .filter((event) => !scopedVisitorIds || scopedVisitorIds.has(String(event.visitorId)))
    .map((event) => ({
      type: "page_view",
      visitorId: event.visitorId,
      timestamp: event.timestamp
    }));
}

function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function inRange(event, startDate, endDate) {
  const time = new Date(event.timestamp).getTime();
  return time >= startDate.getTime() && time <= endDate.getTime();
}

function unique(events, key) {
  return new Set(events.map((event) => event[key]).filter(Boolean)).size;
}

function dayKey(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function buildVisitorDayProfiles(events) {
  const daysByVisitor = new Map();

  events
    .filter((event) => event.type === "page_view" && event.visitorId)
    .forEach((event) => {
      const date = dayKey(event.timestamp);
      if (!date) return;
      if (!daysByVisitor.has(event.visitorId)) daysByVisitor.set(event.visitorId, new Set());
      daysByVisitor.get(event.visitorId).add(date);
    });

  const profileMap = new Map();

  daysByVisitor.forEach((dates, visitorId) => {
    [...dates]
      .sort()
      .forEach((date, index) => {
        const visitDayNumber = index + 1;
        profileMap.set(`${visitorId}::${date}`, {
          visitDate: date,
          visitDayNumber,
          customerType: visitDayNumber === 1 ? "New Customer" : "Returning Customer",
          customerTypeLabel: visitDayNumber === 1 ? "新客户" : "老客户"
        });
      });
  });

  return profileMap;
}

function getVisitorProfile(event, profileMap) {
  const fallback = {
    visitDate: dayKey(event.timestamp),
    visitDayNumber: 1,
    customerType: "New Customer",
    customerTypeLabel: "新客户"
  };

  if (!event.visitorId) return fallback;
  return profileMap.get(`${event.visitorId}::${dayKey(event.timestamp)}`) || fallback;
}

function buildCustomerProfiles(events, visitorDayProfiles, visitorNumbers) {
  const customers = new Map();

  events.forEach((event) => {
    if (!event.visitorId) return;
    const existing = customers.get(event.visitorId);
    const profile = getVisitorProfile(event, visitorDayProfiles);
    const eventTime = new Date(event.timestamp).getTime() || 0;
    const record = existing || {
      visitorId: event.visitorId,
      customerNumber: visitorNumbers.get(event.visitorId) || 0,
      firstSeenAt: event.timestamp,
      lastSeenAt: event.timestamp,
      visitCount: 0,
      sessionIds: new Set(),
      pages: new Set(),
      latest: event,
      profile
    };
    record.visitCount += 1;
    if (event.sessionId) record.sessionIds.add(event.sessionId);
    if (event.page) record.pages.add(event.page);
    if (eventTime < (new Date(record.firstSeenAt).getTime() || eventTime)) record.firstSeenAt = event.timestamp;
    if (eventTime >= (new Date(record.lastSeenAt).getTime() || 0)) {
      record.lastSeenAt = event.timestamp;
      record.latest = event;
      record.profile = profile;
    }
    customers.set(event.visitorId, record);
  });

  return [...customers.values()]
    .sort((a, b) => new Date(b.lastSeenAt) - new Date(a.lastSeenAt))
    .map((record) => ({
      visitorId: record.visitorId,
      customerNumber: record.customerNumber,
      firstSeenAt: record.firstSeenAt,
      lastSeenAt: record.lastSeenAt,
      visitCount: record.visitCount,
      sessionCount: record.sessionIds.size,
      pageCount: record.pages.size,
      country: record.latest.country,
      city: record.latest.city,
      device: record.latest.device,
      browser: record.latest.browser,
      channel: record.latest.channel,
      sourcePlatform: record.latest.sourcePlatform,
      sourceDetail: record.latest.sourceDetail,
      latestPage: record.latest.page,
      visitDate: record.profile.visitDate,
      visitDayNumber: record.profile.visitDayNumber,
      customerType: record.profile.customerType,
      customerTypeLabel: record.profile.customerTypeLabel
    }));
}

function countBy(events, key, limit = 12) {
  const map = new Map();
  events.forEach((event) => {
    const value = event[key] || "Unknown";
    map.set(value, (map.get(value) || 0) + 1);
  });
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

function countBySelector(events, selector, limit = 12) {
  const map = new Map();
  events.forEach((event) => {
    const value = selector(event) || "Unknown";
    map.set(value, (map.get(value) || 0) + 1);
  });
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

export function buildWhatsAppAnalytics(events = [], pageViewEvents = []) {
  const clickEvents = events
    .filter((event) => WHATSAPP_EVENT_TYPES.has(event.type))
    .map((event) => attributeEvent(event));
  const uniqueClickVisitors = unique(clickEvents, "visitorId");
  const eventRows = clickEvents
    .slice()
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .map((event) => ({
      id: event.id,
      timestamp: event.timestamp,
      visitorId: event.visitorId,
      sessionId: event.sessionId,
      page: event.page,
      pageTitle: event.pageTitle || event.page,
      placement: event.whatsapp?.placement || "other",
      component: event.whatsapp?.component || "site-link",
      productSlug: event.whatsapp?.productSlug || "",
      productName: event.whatsapp?.productName || "",
      locale: event.whatsapp?.locale || "",
      country: event.country || "Unknown",
      device: event.device || "Unknown",
      channel: event.channel || "Unknown",
      sourcePlatform: event.sourcePlatform || "Unknown",
      sourceDetail: event.sourceDetail || "",
      outboundUrl: event.outboundUrl || "",
      clickStatus: "clicked"
    }));

  return {
    overview: {
      clicks: clickEvents.length,
      uniqueVisitors: uniqueClickVisitors,
      sessions: unique(clickEvents, "sessionId"),
      clickThroughRate: pageViewEvents.length
        ? Number(((clickEvents.length / pageViewEvents.length) * 100).toFixed(2))
        : 0,
      floatingClicks: clickEvents.filter((event) => event.whatsapp?.placement === "floating").length
    },
    placements: countBySelector(clickEvents, (event) => event.whatsapp?.placement || "other", 12),
    pages: countBySelector(clickEvents, (event) => event.page || "/", 12),
    products: countBySelector(clickEvents.filter((event) => event.whatsapp?.productName), (event) => event.whatsapp.productName, 12),
    countries: countBy(clickEvents, "country", 10),
    devices: countBy(clickEvents, "device", 6),
    channels: countBy(clickEvents, "channel", 8),
    sourcePlatforms: countBy(clickEvents, "sourcePlatform", 10),
    events: eventRows
  };
}

function attributionTouch(event, model = "session") {
  if (model === "first") return event.attribution?.firstTouch || {};
  if (model === "last") return event.attribution?.lastTouch || {};
  return event.attribution?.sessionTouch || {};
}

function acquisitionRows(events, model = "session") {
  const map = new Map();
  events.filter((event) => event.type === "page_view").forEach((event) => {
    const touch = attributionTouch(event, model);
    const key = `${touch.source || event.sourcePlatform || "unknown"}::${touch.medium || event.channel || "unknown"}::${touch.campaign || ""}::${touch.platform || event.sourcePlatform || "Unknown"}::${touch.landingPage || event.page || "/"}`;
    const item = map.get(key) || {
      source: touch.source || event.sourcePlatform || "unknown",
      medium: touch.medium || event.channel || "unknown",
      channel: touch.channel || touch.medium || event.channel || "unknown",
      platform: touch.platform || event.sourcePlatform || "Unknown",
      campaign: touch.campaign || "",
      landingPage: touch.landingPage || event.page || "/",
      visitors: new Set(),
      sessions: new Set(),
      pageViews: 0,
      leads: 0
    };
    item.visitors.add(event.visitorId);
    item.sessions.add(event.sessionId);
    item.pageViews += 1;
    map.set(key, item);
  });

  events.filter((event) => ["submit_inquiry", "submit_form_success"].includes(event.type)).forEach((event) => {
    const touch = attributionTouch(event, model);
    const match = [...map.values()].find((item) =>
      item.source === (touch.source || event.sourcePlatform || "unknown") &&
      item.medium === (touch.medium || event.channel || "unknown") &&
      item.campaign === (touch.campaign || "")
    );
    if (match) match.leads += 1;
  });

  return [...map.values()]
    .map((item) => ({
      ...item,
      visitors: item.visitors.size,
      sessions: item.sessions.size,
      conversionRate: item.pageViews ? Number(((item.leads / item.pageViews) * 100).toFixed(2)) : 0
    }))
    .sort((a, b) => b.pageViews - a.pageViews);
}

function pageStats(events) {
  const map = new Map();
  events
    .filter((event) => event.type === "page_view")
    .forEach((event) => {
      const item = map.get(event.page) || {
        page: event.page,
        title: event.pageTitle || event.page,
        views: 0,
        visitors: new Set(),
        avgDuration: 0,
        durationTotal: 0,
        measured: 0,
        inquiries: 0
      };
      item.views += 1;
      item.visitors.add(event.visitorId);
      if (event.duration > 0) item.measured += 1;
      item.durationTotal += Number(event.duration || 0);
      map.set(event.page, item);
    });

  events
    .filter((event) => ["submit_inquiry", "submit_form_success"].includes(event.type))
    .forEach((event) => {
      const item = map.get(event.page);
      if (item) item.inquiries += 1;
    });

  return [...map.values()]
    .map((item) => ({
      ...item,
      visitors: item.visitors.size,
      avgDuration: item.measured ? Math.round(item.durationTotal / item.measured) : null,
      conversionRate: item.views ? Number(((item.inquiries / item.views) * 100).toFixed(1)) : 0
    }))
    .sort((a, b) => b.views - a.views);
}

function seriesByDay(events, startDate, endDate) {
  const dayMap = new Map();
  for (const date of beijingDateKeys(startDate, endDate)) {
    dayMap.set(date, { date, pv: 0, uv: new Set(), inquiries: 0 });
  }
  events.forEach((event) => {
    const date = dayKey(event.timestamp);
    if (!dayMap.has(date)) return;
    const item = dayMap.get(date);
    if (event.type === "page_view") {
      item.pv += 1;
      item.uv.add(event.visitorId);
    }
    if (["submit_inquiry", "submit_form_success"].includes(event.type)) item.inquiries += 1;
  });
  return [...dayMap.values()].map((item) => ({ ...item, uv: item.uv.size }));
}

function seriesByHour(events, date) {
  const targetDay = dayKey(date);
  const rows = Array.from({ length: 24 }, (_, hour) => ({
    date: `${String(hour).padStart(2, "0")}:00`,
    pv: 0,
    uv: new Set()
  }));
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    hourCycle: "h23"
  });
  events.forEach((event) => {
    if (event.type !== "page_view" || dayKey(event.timestamp) !== targetDay) return;
    const hour = Number(formatter.format(new Date(event.timestamp)));
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) return;
    rows[hour].pv += 1;
    if (event.visitorId) rows[hour].uv.add(event.visitorId);
  });
  return rows.map((row) => ({ date: row.date, pv: row.pv, uv: row.uv.size }));
}

function resolveSnapshotRange({ days = 14, startDate, endDate } = {}) {
  const resolvedEnd = endDate ? new Date(endDate) : new Date();
  const resolvedStart = startDate ? new Date(startDate) : daysAgo(days - 1);
  if (!startDate) resolvedStart.setHours(0, 0, 0, 0);
  if (!endDate) resolvedEnd.setHours(23, 59, 59, 999);
  const rangeDays = Math.max(1, Math.ceil((resolvedEnd - resolvedStart + 1) / 86400000));
  return { startDate: resolvedStart, endDate: resolvedEnd, rangeDays };
}

function snapshotCacheKey({ startDate, endDate, includeSearchConsole }) {
  return [
    ANALYTICS_QUALITY_VERSION,
    startDate.toISOString(),
    endDate.toISOString(),
    includeSearchConsole ? "gsc" : "analytics",
    getAnalyticsStorageMode()
  ].join("|");
}

async function readStoredSnapshot(cacheKey) {
  if (!isDatabaseConfigured()) return null;
  try {
    const stored = await readDatabaseAnalyticsSnapshot({
      cacheKey,
      maxAgeMs: PERSISTENT_SNAPSHOT_TTL_MS,
      allowStale: false
    });
    if (!stored?.snapshot) return null;
    return {
      ...stored.snapshot,
      cache: {
        status: "persistent-hit",
        generatedAt: stored.snapshot.generatedAt || stored.generatedAt,
        ttlMs: PERSISTENT_SNAPSHOT_TTL_MS,
        ageMs: stored.ageMs,
        eventCount: stored.eventCount
      }
    };
  } catch (error) {
    console.error("Database analytics snapshot read failed", error);
    lastAnalyticsDatabaseError = publicDatabaseError(error);
    return null;
  }
}

async function writeStoredSnapshot({ cacheKey, options, startDate, endDate, dashboard, eventCount }) {
  if (!isDatabaseConfigured() || options.store === false || options.includeSearchConsole === true) return;
  try {
    await writeDatabaseAnalyticsSnapshot({
      cacheKey,
      preset: options.preset || "",
      rangeStart: startDate.toISOString(),
      rangeEnd: endDate.toISOString(),
      snapshot: dashboard,
      eventCount
    });
  } catch (error) {
    console.error("Database analytics snapshot write failed", error);
    lastAnalyticsDatabaseError = publicDatabaseError(error);
  }
}

async function computeAnalyticsSnapshot({ options, startDate, endDate, rangeDays, includeSearchConsole, useCache, cacheKey }) {
  const [currentEvents, formEvents] = await Promise.all([
    readAnalyticsEvents({startDate, endDate, days: Math.min(731, rangeDays + 3), report: true}),
    readInquiryConversions({startDate, endDate})
  ]);
  const currentVisitorIds = [...new Set(currentEvents.map((event) => event?.visitorId).filter(Boolean).map(String))];
  const historyEvents = await readVisitorHistoryEvents({
    days: 731,
    visitorIds: currentVisitorIds
  });
  const visitorDayProfiles = buildVisitorDayProfiles(historyEvents);
  const visitorNumbers = new Map(currentVisitorIds.map((visitorId) => [visitorId, adminVisitorCode(visitorId)]));
  const scopedEvents = currentEvents.map(cleanStoredEvent).filter((event) => inRange(event, startDate, endDate));
  const pageViewEvents = pairDurations(scopedEvents);
  const events = pageViewEvents.concat(formEvents.map(cleanStoredEvent), scopedEvents.filter(e => WHATSAPP_EVENT_TYPES.has(e.type)));
  const attributedPageViewEvents = pageViewEvents.map(attributeEvent);
  const customerProfiles = buildCustomerProfiles(attributedPageViewEvents, visitorDayProfiles, visitorNumbers);

  const sessions = unique(pageViewEvents, "sessionId");
  const sessionPageViews = new Map();
  pageViewEvents.forEach((event) => {
    const sessionId = event.sessionId || event.visitorId || event.id;
    sessionPageViews.set(sessionId, (sessionPageViews.get(sessionId) || 0) + 1);
  });
  const bounceRate = sessionPageViews.size
    ? Math.round(
        ([...sessionPageViews.values()].filter((views) => views <= 1).length / sessionPageViews.size) * 100
      )
    : 0;
  const avgDuration = meanDuration(pageViewEvents);
  const journeyMap = new Map();

  events.forEach((event) => {
    if (!event.previousPage || event.type !== "page_view") return;
    const key = `${event.previousPage} -> ${event.page}`;
    journeyMap.set(key, (journeyMap.get(key) || 0) + 1);
  });

  const pages = pageStats(events);
  const dashboard = {
    rangeDays,
    rangeStart: startDate.toISOString(),
    rangeEnd: endDate.toISOString(),
    storageMode: lastAnalyticsDatabaseError ? "database-unavailable-file-fallback" : getAnalyticsStorageMode(),
    databaseStatus: lastAnalyticsDatabaseError ? "unavailable" : isDatabaseConfigured() ? "ok" : "not-configured",
    databaseError: lastAnalyticsDatabaseError,
    trackingConfigured: isDatabaseConfigured() || canUseFileAnalytics(),
    generatedAt: new Date().toISOString(),
    overview: {
      pageViews: pageViewEvents.length,
      uniqueVisitors: unique(pageViewEvents, "visitorId"),
      sessions,
      inquiries: formEvents.length,
      avgDuration,
      bounceRate
    },
    traffic: {
      series: seriesByDay(events, startDate, endDate),
      hourlySeries: seriesByHour(events, endDate),
      channels: countBy(attributedPageViewEvents, "channel", 8),
      countries: countBy(pageViewEvents, "country", 260),
      sourcePlatforms: countBy(attributedPageViewEvents, "sourcePlatform", 10),
      devices: countBy(pageViewEvents, "device", 6),
      browsers: countBy(pageViewEvents, "browser", 6),
      operatingSystems: countBy(pageViewEvents, "os", 6)
    },
    acquisition: {
      session: acquisitionRows(attributedPageViewEvents.concat(formEvents), "session"),
      first: acquisitionRows(attributedPageViewEvents.concat(formEvents), "first"),
      last: acquisitionRows(attributedPageViewEvents.concat(formEvents), "last"),
      campaigns: acquisitionRows(attributedPageViewEvents.concat(formEvents), "session")
        .filter((row) => row.campaign)
        .map((row) => ({
          utm_campaign: row.campaign,
          utm_source: row.source,
          utm_medium: row.medium,
          visitors: row.visitors,
          sessions: row.sessions,
          pageViews: row.pageViews,
          leads: row.leads,
          conversionRate: row.conversionRate
        }))
    },
    visitors: attributedPageViewEvents
      .slice()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .map((event) => {
        const profile = getVisitorProfile(event, visitorDayProfiles);
        return {
          visitorId: event.visitorId,
          customerNumber: visitorNumbers.get(event.visitorId) || 0,
          sessionId: event.sessionId,
          country: event.country,
          city: event.city,
          device: event.device,
          browser: event.browser,
          os: event.os,
          channel: event.channel,
          sourcePlatform: event.sourcePlatform,
          sourceDetail: event.sourceDetail,
          referrer: event.referrer || "",
          page: event.page,
          ip: event.ip,
          timestamp: event.timestamp,
          visitDate: profile.visitDate,
          visitDayNumber: profile.visitDayNumber,
          customerType: profile.customerType,
          customerTypeLabel: profile.customerTypeLabel
        };
      }),
    customerProfiles,
    pages,
    whatsapp: buildWhatsAppAnalytics(events, pageViewEvents),
    landingJourneys: attributedPageViewEvents
      .slice()
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .map((event) => {
        const profile = getVisitorProfile(event, visitorDayProfiles);
        return {
          timestamp: event.timestamp,
          customerNumber: visitorNumbers.get(event.visitorId) || 0,
          page: event.page,
          pageTitle: event.pageTitle || event.page,
          previousPage: event.previousPage || "Direct entry",
          visitorId: event.visitorId,
          sessionId: event.sessionId,
          country: event.country,
          device: event.device,
          channel: event.channel,
          sourcePlatform: event.sourcePlatform,
          sourceDetail: event.sourceDetail,
          visitDate: profile.visitDate,
          visitDayNumber: profile.visitDayNumber,
          customerType: profile.customerType,
          customerTypeLabel: profile.customerTypeLabel
        };
      }),
    journeys: [...journeyMap.entries()]
      .map(([route, value]) => ({ route, value }))
      .sort((a, b) => b.value - a.value),
    searchConsole: includeSearchConsole
      ? await getSearchConsoleSnapshot({ startDate, endDate, days: rangeDays })
      : getEmptySearchConsoleSnapshot()
  };

  if (useCache) {
    snapshotCache.set(cacheKey, { createdAt: Date.now(), value: dashboard });
    if (snapshotCache.size > 20) {
      const oldestKey = snapshotCache.keys().next().value;
      snapshotCache.delete(oldestKey);
    }
  }

  await writeStoredSnapshot({ cacheKey, options, startDate, endDate, dashboard, eventCount: currentEvents.length });

  return dashboard;
}

export async function readAnalyticsVisitorJourney({ visitorId = "", sessionId = "", clickedAt } = {}) {
  const safeVisitorId = String(visitorId || "").trim().slice(0, 80);
  const safeSessionId = String(sessionId || "").trim().slice(0, 80);
  if (safeVisitorId && excludedVisitorIds().has(safeVisitorId)) return { available: true, events: [] };
  if (!safeVisitorId && !safeSessionId) return { available: true, events: [] };

  if (isDatabaseConfigured()) {
    try {
      const events = await readDatabaseVisitorJourney({
        visitorId: safeVisitorId,
        sessionId: safeSessionId,
        submittedAt: clickedAt || new Date().toISOString(),
        beforeDays: 365,
        afterDays: 1,
        limit: 120
      });
      return {
        available: true,
        events: (events || []).filter(isCustomerJourneyEvent)
      };
    } catch (error) {
      lastAnalyticsDatabaseError = publicDatabaseError(error);
      return { available: false, events: [] };
    }
  }

  if (!canUseFileAnalytics()) return { available: false, events: [] };
  const events = await readAnalyticsEvents({ days: 365, limit: ANALYTICS_SNAPSHOT_EVENT_LIMIT });
  return {
    available: true,
    events: events
      .filter((event) => (safeVisitorId && event.visitorId === safeVisitorId) || (safeSessionId && event.sessionId === safeSessionId))
      .filter(isCustomerJourneyEvent)
      .map(cleanStoredEvent)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 120)
  };
}

export async function getAnalyticsSnapshot(options = {}) {
  const { startDate, endDate, rangeDays } = resolveSnapshotRange(options);
  const includeSearchConsole = options.includeSearchConsole === true;
  const useCache = options.cache !== false;
  const cacheKey = snapshotCacheKey({ startDate, endDate, includeSearchConsole });
  const cached = snapshotCache.get(cacheKey);
  if (useCache && cached && Date.now() - cached.createdAt < SNAPSHOT_CACHE_TTL_MS) {
    return {
      ...cached.value,
      cache: {
        status: "hit",
        generatedAt: cached.value.generatedAt,
        ttlMs: SNAPSHOT_CACHE_TTL_MS
      }
    };
  }

  if (useCache && options.preferStoredSnapshot !== false && includeSearchConsole !== true) {
    const stored = await readStoredSnapshot(cacheKey);
    if (stored) {
      snapshotCache.set(cacheKey, { createdAt: Date.now(), value: stored });
      return stored;
    }
  }

  const read = () => computeAnalyticsSnapshot({options,startDate,endDate,rangeDays,includeSearchConsole,useCache,cacheKey});
  if (!useCache || options.store === false) return read();
  if (!snapshotReads.has(cacheKey)) {
    snapshotReads.set(cacheKey,read().finally(() => snapshotReads.delete(cacheKey)));
  }
  return snapshotReads.get(cacheKey);
}

export async function refreshStoredAnalyticsSnapshots(ranges = []) {
  const results = [];
  for (const range of ranges) {
    const started = Date.now();
    try {
      const snapshot = await getAnalyticsSnapshot({
        ...range,
        cache: false,
        preferStoredSnapshot: false,
        store: true
      });
      results.push({
        preset: range.preset || "",
        status: "success",
        durationMs: Date.now() - started,
        pageViews: snapshot.overview?.pageViews || 0,
        generatedAt: snapshot.generatedAt
      });
    } catch (error) {
      results.push({
        preset: range.preset || "",
        status: "failed",
        durationMs: Date.now() - started,
        error: publicDatabaseError(error) || "snapshot refresh failed"
      });
    }
  }
  return results;
}

export async function countAnalyticsEvents(options = {}) {
  if (isDatabaseConfigured()) {
    try {
      const count = await countDatabaseAnalyticsEvents(options);
      lastAnalyticsDatabaseError = "";
      return count ?? 0;
    } catch (error) {
      console.error("Database analytics count failed", error);
      lastAnalyticsDatabaseError = publicDatabaseError(error);
      throw error;
    }
  }

  const events = await readAnalyticsEvents({ ...options, limit: ANALYTICS_SNAPSHOT_EVENT_LIMIT });
  return events.length;
}

// Health checks must not materialize the full admin dashboard. That work includes
// visitor-history and attribution queries which are useful in the dashboard but
// can turn a simple liveness probe into an avoidable timeout.
export async function getAnalyticsHealth() {
  let eventCount = null;
  try {
    eventCount = await countAnalyticsEvents({ days: 1 });
  } catch {
    // Health must report the outage without presenting a failed read as zero events.
  }
  return {
    storageMode: lastAnalyticsDatabaseError ? "database-unavailable" : getAnalyticsStorageMode(),
    databaseStatus: lastAnalyticsDatabaseError ? "unavailable" : isDatabaseConfigured() ? "ok" : "not-configured",
    databaseError: lastAnalyticsDatabaseError,
    recentEventCount: eventCount,
    generatedAt: new Date().toISOString()
  };
}

export function getEmptySearchConsoleSnapshot() {
  const configured = Boolean(
    process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL &&
      process.env.GOOGLE_CLIENT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY
  );

  return {
    configured,
    live: false,
    siteUrl: process.env.GOOGLE_SEARCH_CONSOLE_SITE_URL || "https://www.cowinmagnet.com/",
    overview: {
      clicks: 0,
      impressions: 0,
      ctr: 0,
      position: 0,
      indexedPages: 0,
      notIndexedPages: 0
    },
    queries: [],
    pages: [],
    countries: [],
    devices: [],
    indexingStatus: []
  };
}

export async function getSearchConsoleSnapshot(options = {}) {
  const fallback = getEmptySearchConsoleSnapshot();

  try {
    const liveSnapshot = await getLiveSearchConsoleSnapshot(options);
    return liveSnapshot || fallback;
  } catch (error) {
    console.error("Search Console API read failed", error);
    return {
      ...fallback,
      live: false,
      error: "Search Console API connection failed. Check service account permissions and environment variables."
    };
  }
}
