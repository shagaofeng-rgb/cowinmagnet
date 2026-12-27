// Keep automated clients in their own operational counts. No IP or field values are exposed.
export const automationPattern = "bot|crawl|spider|headlesschrome|lighthouse|pagespeed|slurp|facebookexternalhit|bingpreview|urlinspectiontool|uptimerobot|playwright|phantomjs";
const automated = new RegExp(automationPattern, "i");
export function isAutomated(event) {
  return automated.test(event?.userAgent || "");
}

export function audienceSQL(params) {
  const bind = value => "$" + params.push(value);
  const list = name => (process.env[name] || "").split(",").map(v => v.trim()).filter(Boolean);
  const visitor = bind(list("ANALYTICS_EXCLUDED_VISITOR_IDS"));
  const ips = bind(list("ANALYTICS_EXCLUDED_IPS"));
  const pattern = bind(automationPattern);
  const markers = bind("\\m(test|testing|monitor|automation)\\M");
  return [
    "coalesce(visitor_id,'') <> ALL(" + visitor + "::text[])",
    "coalesce(ip,'') <> ALL(" + ips + "::text[])",
    "coalesce(payload->>'isTest','false') <> 'true'",
    "coalesce(payload->>'operatorTraffic','false') <> 'true'",
    "coalesce(payload->>'userAgent','') !~* " + pattern,
    "concat_ws(' ',visitor_id,session_id,payload->>'userAgent',payload->>'sourcePath',payload->>'eventId', " +
      "payload#>>'{attribution,sessionTouch,source}',payload#>>'{attribution,sessionTouch,medium}',payload#>>'{attribution,sessionTouch,campaign}'," +
      "payload#>>'{utm,source}',payload#>>'{utm,medium}',payload#>>'{utm,campaign}') !~* " + markers
  ].join(" AND ");
}

// A visibility report is cumulative for one navigation. Never sum multiple reports for that view.
export function pairDurations(events) {
  const key = e => JSON.stringify([e.visitorId, e.sessionId, e.page, e.eventId || ""]);
  const reports = new Map(), counts = new Map();
  for (const e of events) {
    if (e.type === "page_view") counts.set(key(e), (counts.get(key(e)) || 0) + 1);
    if (e.type !== "session_end" || !(e.duration > 0 && e.duration <= 14400)) continue;
    const k = key(e);
    if (!reports.has(k) || reports.get(k).duration < e.duration) reports.set(k, e);
  }
  return events.filter(e => e.type === "page_view").map(view => {
    const k = key(view);
    const end = reports.get(k);
    const measured = end && counts.get(k) === 1 && +new Date(end.timestamp) >= +new Date(view.timestamp);
    return {...view, duration: measured ? end.duration : view.duration > 0 && view.duration <= 14400 ? view.duration : null};
  });
}

export function meanDuration(views) {
  const measured = views.filter(v => v.duration > 0);
  return measured.length ? Math.round(measured.reduce((s,v) => s + v.duration, 0) / measured.length) : null;
}
