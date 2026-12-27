"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { attributionToUtm, buildAttributionState, classifyTraffic } from "@/lib/trafficAttribution";
import { getClientTrackingIdentity } from "@/lib/clientTrackingIdentity";

const firstTouchKey = "traffic_first_touch";
const lastTouchKey = "traffic_last_touch";
const sessionTouchKey = "traffic_session";
const visitorCookieKey = "anonymous_visitor_id";

function readJsonStorage(storage, key) {
  try {
    const value = storage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function writeCookie(key, value, maxAgeDays = 90) {
  const encoded = encodeURIComponent(JSON.stringify(value));
  document.cookie = `${key}=${encoded}; Max-Age=${maxAgeDays * 86400}; Path=/; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
}

function getVisitorId() {
  const { visitorId: value } = getClientTrackingIdentity();
  document.cookie = `${visitorCookieKey}=${encodeURIComponent(value)}; Max-Age=${365 * 86400}; Path=/; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
  return value;
}

function getSessionId() {
  return getClientTrackingIdentity().sessionId;
}

function getExternalReferrer() {
  if (!document.referrer) return "";
  try {
    const referrerUrl = new URL(document.referrer);
    return referrerUrl.origin === window.location.origin ? "" : referrerUrl.origin;
  } catch {
    return "";
  }
}

function getSessionAttribution(searchParams) {
  const currentTouch = classifyTraffic({
    currentUrl: window.location.origin + window.location.pathname,
    search: searchParams?.toString() || window.location.search,
    referrer: getExternalReferrer(),
    locale: document.documentElement.lang || window.location.pathname.split("/").filter(Boolean)[0] || "en"
  });
  const state = buildAttributionState({
    firstTouch: readJsonStorage(window.localStorage, firstTouchKey),
    lastTouch: readJsonStorage(window.localStorage, lastTouchKey),
    sessionTouch: readJsonStorage(window.sessionStorage, sessionTouchKey),
    currentTouch
  });

  window.localStorage.setItem(firstTouchKey, JSON.stringify(state.firstTouch));
  window.localStorage.setItem(lastTouchKey, JSON.stringify(state.lastTouch));
  window.sessionStorage.setItem(sessionTouchKey, JSON.stringify(state.sessionTouch));
  writeCookie(firstTouchKey, state.firstTouch, 365);
  writeCookie(lastTouchKey, state.lastTouch, 90);
  writeCookie(sessionTouchKey, state.sessionTouch, 1);
  window.__cowinAttribution = state;

  return {
    referrer: currentTouch.referrer || state.sessionTouch.referrer || "",
    utm: attributionToUtm(currentTouch),
    attribution: state
  };
}

function sendAnalyticsEvent(payload) {
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon("/api/analytics/track", blob)) return;
  }

  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true
  }).catch(() => {});
}

function buildWhatsAppClickContext(link) {
  const dataset = link.dataset || {};
  const fallbackPlacement = link.classList?.contains("whatsapp-float") ? "floating" : "other";
  const createClickId = () => {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    return `wa-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };

  return {
    status: "clicked",
    placement: dataset.whatsappPlacement || fallbackPlacement,
    component: dataset.whatsappComponent || "site-link",
    productSlug: dataset.whatsappProductSlug || "",
    productName: dataset.whatsappProductName || "",
    locale: document.documentElement.lang || window.location.pathname.split("/").filter(Boolean)[0] || "en",
    clickId: createClickId()
  };
}

function trackMetaContact(eventType, extra = {}) {
  window.__cowinMetaTrack?.("Contact", {
    content_name: extra.targetText || "Website contact intent",
    content_category: eventType === "click_whatsapp" ? "WhatsApp" : eventType === "click_email" ? "Email" : "Phone"
  }, { sendServer: true });
}

function publicTrackEvent(type, extra = {}) {
  const attribution = window.__cowinAttribution || {
    firstTouch: readJsonStorage(window.localStorage, firstTouchKey),
    lastTouch: readJsonStorage(window.localStorage, lastTouchKey),
    sessionTouch: readJsonStorage(window.sessionStorage, sessionTouchKey)
  };
  sendAnalyticsEvent({
    type,
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    page: extra.page || window.location.pathname,
    pageTitle: document.title,
    referrer: attribution?.sessionTouch?.referrer || "",
    utm: attributionToUtm(attribution?.sessionTouch || {}),
    attribution,
    targetText: extra.targetText || "",
    outboundUrl: extra.outboundUrl || "",
    whatsapp: extra.whatsapp || undefined,
    timestamp: new Date().toISOString()
  });
  if (["click_whatsapp", "click_email", "click_phone"].includes(type)) {
    trackMetaContact(type, extra);
  }
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const previousPageRef = useRef("");
  const scrollDepthRef = useRef(new Set());

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return;
    window.__cowinTrackEvent = publicTrackEvent;

    const page = pathname || "/";
    let attribution;
    try {
      attribution = getSessionAttribution(searchParams);
    } catch {
      // Storage can be disabled by the browser. Keep RFQs independent of analytics.
      delete window.__cowinTrackEvent;
      return;
    }
    const eventBase = {
      visitorId: getVisitorId(),
      sessionId: getSessionId(),
      page,
      eventId: window.crypto?.randomUUID?.() || "view-" + Date.now() + "-" + Math.random().toString(36).slice(2),
      previousPage: previousPageRef.current,
      pageTitle: document.title,
      referrer: attribution.referrer,
      utm: attribution.utm,
      attribution: attribution.attribution,
      timestamp: new Date().toISOString()
    };

    let since = document.hidden ? null : performance.now();
    let visibleMs = 0;
    let last = 0;
    scrollDepthRef.current = new Set();
    sendAnalyticsEvent({ ...eventBase, type: "page_view" });
    if (document.querySelector(".product-detail-workspace") && previousPageRef.current.split("?")[0] !== pathname) publicTrackEvent("view_product");
    previousPageRef.current = page;

    const reportDuration = () => {
      if (since === null) return;
      visibleMs += performance.now() - since;
      since = null;
      const duration = Math.round(visibleMs / 1000);
      if (duration <= last) return;
      last = duration;
      sendAnalyticsEvent({ ...eventBase, type: "session_end", duration, timestamp: new Date().toISOString() });
    };
    const visibility = () => {
      if (document.hidden) reportDuration();
      else since ??= performance.now();
    };
    window.addEventListener("pageshow", visibility);
    window.addEventListener("pagehide", reportDuration);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      reportDuration();
      window.removeEventListener("pagehide", reportDuration);
      window.removeEventListener("pageshow", visibility);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [pathname, searchParams]);

  useEffect(() => {
    if (pathname?.startsWith("/admin")) return undefined;

    function handleScroll() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const depth = Math.round((window.scrollY / scrollable) * 100);
      [25, 50, 75, 100].forEach((milestone) => {
        if (depth >= milestone && !scrollDepthRef.current.has(milestone)) {
          scrollDepthRef.current.add(milestone);
          sendAnalyticsEvent({
            type: "scroll_depth",
            visitorId: getVisitorId(),
            sessionId: getSessionId(),
            page: window.location.pathname,
            pageTitle: document.title,
            scrollDepth: milestone,
            timestamp: new Date().toISOString()
          });
        }
      });
    }

    function handleClick(event) {
      const link = event.target.closest?.("a");
      if (!link?.href) return;
      const targetUrl = new URL(link.href);
      if (targetUrl.origin === window.location.origin) {
        if (targetUrl.pathname.endsWith("/request-quote") || targetUrl.hash === "#product-inquiry") publicTrackEvent("click_request_quote");
        if (/\/products\/[^/]+$/.test(targetUrl.pathname) && targetUrl.pathname !== pathname && link.closest(".product-card,.product-related-grid,.cowin-home-product-stage,.cowin-home-hero")) publicTrackEvent("select_product");
        if (link.hasAttribute("download")) publicTrackEvent("download_datasheet");
      } else {
        const lowerHref = link.href.toLowerCase();
        const eventType = lowerHref.includes("wa.me") || lowerHref.includes("whatsapp")
          ? "click_whatsapp"
          : lowerHref.startsWith("mailto:")
            ? "click_email"
            : lowerHref.startsWith("tel:")
              ? "click_phone"
              : "outbound_link_click";
        sendAnalyticsEvent({
          type: eventType,
          visitorId: getVisitorId(),
          sessionId: getSessionId(),
          page: window.location.pathname,
          pageTitle: document.title,
          attribution: window.__cowinAttribution || null,
          outboundUrl: /^https?:$/.test(targetUrl.protocol) ? targetUrl.origin + targetUrl.pathname : targetUrl.protocol,
          targetText: link.textContent?.trim().slice(0, 120) || "",
          ...(eventType === "click_whatsapp" ? { whatsapp: buildWhatsAppClickContext(link) } : {}),
          timestamp: new Date().toISOString()
        });
        if (["click_whatsapp", "click_email", "click_phone"].includes(eventType)) {
          trackMetaContact(eventType, { targetText: link.textContent?.trim().slice(0, 120) || "" });
        }
      }
    }

    const started = new WeakSet();
    function handleStart(event) {
      const form = event.target.closest?.("form.quote-form,form.cowin-home-selector");
      if (!form || started.has(form)) return;
      started.add(form);
      publicTrackEvent(form.matches(".quote-form") ? "start_form" : "start_equipment_selection");
    }
    function handleSubmit(event) {
      if (event.target?.dataset?.homeEvent === "selector_submit") publicTrackEvent("complete_equipment_selection");
    }
    document.addEventListener("focusin", handleStart);
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("click", handleClick);
    document.addEventListener("submit", handleSubmit, true);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("click", handleClick);
      document.removeEventListener("focusin", handleStart);
      document.removeEventListener("submit", handleSubmit, true);
    };
  }, [pathname]);

  return null;
}
