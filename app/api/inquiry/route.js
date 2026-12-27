import { validPhone, validDrawingLink } from "@/lib/contactRules";
import { getProductBySlugWithCms } from "@/lib/productCms";
import { getProductInquiryModel } from "@/lib/productDisplay";
import { getLocalizedProductTitle } from "@/lib/productLocalizedTitle";
import { isLocale } from "@/lib/i18n";
import { createHash } from "node:crypto";
import { after } from "next/server";
import { appendConversionAttribution } from "@/lib/analyticsDatabase";
import { recordInquiryNotificationResult, saveInquirySubmission } from "@/lib/inquiryStore";
import { sendInquiryNotification } from "@/lib/inquiryNotification";
import { inquiryApplicationDetails } from "@/lib/inquiryApplicationDetails";
import { buildMetaUserData, sendMetaCapiEvent } from "@/lib/metaConversions";
import { safeSiteUrl } from "@/lib/siteUrlSafety";
import { isCronAuthorized } from "@/lib/cronAuth";
import { hasMarketingConsent } from "@/lib/marketingConsent";

export const runtime = "nodejs";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_TEXT_LENGTH = 3000;
const MAX_REQUEST_BYTES = 24 * 1024;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const inquiryRateLimit = globalThis.__cowinInquiryRateLimit || new Map();
globalThis.__cowinInquiryRateLimit = inquiryRateLimit;

function validate(payload) {
  const errors = {};
  const text = (key) => typeof payload[key] === "string" ? payload[key].trim() : "";
  if (!text("name")) errors.name = "Name is required.";
  if (!text("email") && !text("phone")) errors.email = "Provide an email or WhatsApp number.";
  if (text("email") && !emailPattern.test(text("email"))) errors.email = "Email format is invalid.";
  if (text("phone") && !validPhone(text("phone"))) errors.phone = "Phone format is invalid.";
  if (text("attachmentNote") && !validDrawingLink(text("attachmentNote"))) errors.attachmentNote = "Enter an HTTPS link.";
  if (!text("message")) errors.message = "Message is required.";
  if (payload.website && (typeof payload.website !== "string" || payload.website.trim())) errors.website = "Spam submission blocked.";
  if (payload.consent !== true && payload.consent !== "true") errors.consent = "Business inquiry confirmation is required.";
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value === "string" && value.length > MAX_TEXT_LENGTH) {
      errors[key] = "This field is too long.";
    }
  }
  return errors;
}

function clientIp(request) {
  // Vercel strips and recreates X-Forwarded-For before the request reaches this
  // route. Outside Vercel, do not treat a browser-supplied value as authoritative.
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (request.headers.get("x-vercel-id") && forwarded) return forwarded;
  return request.headers.get("x-real-ip") || "unknown";
}

function checkRateLimit(key) {
  const now = Date.now();
  const bucket = inquiryRateLimit.get(key) || [];
  const recent = bucket.filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);
  recent.push(now);
  inquiryRateLimit.set(key, recent);
  return recent.length <= RATE_LIMIT_MAX;
}

function escapeHtml(value) {
  return String(value || "-").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inquiryText(payload) {
  const attribution = attributionLines(payload.attribution);
  return [
    "New Cowinmagnet B2B Inquiry",
    "",
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    `Phone / WhatsApp: ${payload.phone}`,
    `Company: ${payload.company || "-"}`,
    `Country / Region: ${payload.country || "-"}`,
    `Buyer Type: ${payload.buyerType || "-"}`,
    `Product Page: ${payload.productName || "-"}`,
    `Product Model: ${payload.productModel || "-"}`,
    `Product Family: ${payload.productFamily || "-"}`,
    `Product Requirement: ${payload.productRequirement || "-"}`,
    `Application Industry: ${payload.applicationIndustry || "-"}`,
    `Material Type: ${payload.materialType || "-"}`,
    `Belt Width / Capacity: ${payload.beltWidth || "-"}`,
    `Installation Position: ${payload.installationPosition || "-"}`,
    ...inquiryApplicationDetails(payload).map(([label, value]) => `${label}: ${value}`),
    `Product Selection Details: ${payload.selectionDetails || "-"}`,
    `Expected Quantity: ${payload.expectedQuantity || "-"}`,
    `Source Page: ${payload.sourcePath || "-"}`,
    `Source Language: ${payload.sourceLanguage || "-"}`,
    `UTM / Query: ${payload.utm || "-"}`,
    `Client IP: ${payload.clientIp || "-"}`,
    `User Agent: ${payload.userAgent || "-"}`,
    `Submitted At: ${payload.submittedAt || "-"}`,
    "",
    "Attribution:",
    ...attribution,
    "",
    "Message:",
    payload.message || "-"
  ].join("\n");
}

function inquiryHtml(payload) {
  const attribution = payload.attribution || {};
  const rows = [
    ["Name", payload.name],
    ["Email", payload.email],
    ["Phone / WhatsApp", payload.phone],
    ["Company", payload.company || "-"],
    ["Country / Region", payload.country || "-"],
    ["Buyer Type", payload.buyerType || "-"],
    ["Product Page", payload.productName || "-"],
    ["Product Model", payload.productModel || "-"],
    ["Product Family", payload.productFamily || "-"],
    ["Product Requirement", payload.productRequirement || "-"],
    ["Application Industry", payload.applicationIndustry || "-"],
    ["Material Type", payload.materialType || "-"],
    ["Belt Width / Capacity", payload.beltWidth || "-"],
    ["Installation Position", payload.installationPosition || "-"],
    ...inquiryApplicationDetails(payload),
    ["Product Selection Details", payload.selectionDetails || "-"],
    ["Expected Quantity", payload.expectedQuantity || "-"],
    ["Source Page", payload.sourcePath || "-"],
    ["Source Language", payload.sourceLanguage || "-"],
    ["UTM / Query", payload.utm || "-"],
    ["Client IP", payload.clientIp || "-"],
    ["User Agent", payload.userAgent || "-"],
    ["Submitted At", payload.submittedAt || "-"]
  ];
  const attributionRows = [
    ["First Touch", attributionSummary(attribution.firstTouch)],
    ["Last Touch", attributionSummary(attribution.lastTouch)],
    ["Session Touch", attributionSummary(attribution.sessionTouch)]
  ];

  return `
    <div style="font-family:Arial,sans-serif;color:#101722;line-height:1.6">
      <h2 style="margin:0 0 16px;color:#07111f">New Cowinmagnet B2B Inquiry</h2>
      <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">
        ${rows
          .map(
            ([label, value]) => `
              <tr>
                <td style="width:180px;padding:10px;border:1px solid #d9e1ea;background:#f6f8fb;font-weight:700">${label}</td>
                <td style="padding:10px;border:1px solid #d9e1ea">${escapeHtml(value)}</td>
              </tr>
            `
          )
          .join("")}
      </table>
      <h3 style="margin:20px 0 8px">Attribution</h3>
      <table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse">
        ${attributionRows
          .map(
            ([label, value]) => `
              <tr>
                <td style="width:180px;padding:10px;border:1px solid #d9e1ea;background:#f6f8fb;font-weight:700">${label}</td>
                <td style="padding:10px;border:1px solid #d9e1ea">${escapeHtml(value)}</td>
              </tr>
            `
          )
          .join("")}
      </table>
      <h3 style="margin:20px 0 8px">Message</h3>
      <div style="padding:14px;border:1px solid #d9e1ea;background:#f9fbfe;white-space:pre-wrap">${escapeHtml(payload.message)}</div>
    </div>
  `;
}

function attributionSummary(touch = {}) {
  return [
    touch.source || "-",
    touch.medium || "",
    touch.campaign ? `campaign=${touch.campaign}` : "",
    touch.platform ? `platform=${touch.platform}` : "",
    touch.landingPage ? `landing=${touch.landingPage}` : ""
  ].filter(Boolean).join(" / ");
}

function attributionLines(attribution = {}) {
  return [
    `First Touch: ${attributionSummary(attribution.firstTouch)}`,
    `Last Touch: ${attributionSummary(attribution.lastTouch)}`,
    `Session Touch: ${attributionSummary(attribution.sessionTouch)}`
  ];
}

async function recordInquiryAttribution(payload) {
  if (payload.email?.toLowerCase() === "monthly-form-test@cowinmagnet.com") return;
  const conversionId = `inquiry-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  await appendConversionAttribution({
    id: conversionId,
    conversionType: "submit_inquiry",
    conversionId,
    visitorId: payload.visitorId || payload.attribution?.visitorId || "",
    sessionId: payload.sessionId || payload.attribution?.sessionId || "",
    attribution: payload.attribution || {},
    sourcePath: payload.sourcePath || "",

    country: payload.country || "",
    convertedAt: payload.submittedAt || new Date().toISOString()
  }).catch((error) => {
    console.error("Inquiry attribution write failed", error);
  });
}

async function recordMetaLead(payload) {
  const eventSourceUrl = safeSiteUrl(payload.pageUrl || payload.sourcePath);
  if (!eventSourceUrl) return;

  const result = await sendMetaCapiEvent({
    eventName: "Lead",
    eventId: payload.metaEventId,
    eventSourceUrl,
    userData: buildMetaUserData({
      visitorId: payload.visitorId || payload.attribution?.visitorId,
      fbp: payload.metaFbp,
      fbc: payload.metaFbc,
      clientIp: payload.clientIp,
      clientUserAgent: payload.userAgent
    }),
    customData: {
      content_name: payload.productName || "Website inquiry",
      content_category: "B2B inquiry"
    }
  });

  if (!result.ok && !result.skipped) {
    console.warn("Meta CAPI Lead was not confirmed", { reason: result.reason || "rejected", status: result.status || 0 });
  }
}

export async function POST(request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_REQUEST_BYTES) {
    return Response.json({ message: "Request is too large." }, { status: 413 });
  }

  let payload;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ message: "Invalid request body." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return Response.json({ message: "Invalid request body." }, { status: 400 });
  }

  if (Buffer.byteLength(JSON.stringify(payload), "utf8") > MAX_REQUEST_BYTES) {
    return Response.json({ message: "Request is too large." }, { status: 413 });
  }

  // A public caller cannot hide a genuine inquiry by declaring it a test.
  const isMarkedTest = payload.isTest === true && payload.formType === "test" && isCronAuthorized(request);
  const ip = clientIp(request);
  payload = {
    ...payload,
    formType: isMarkedTest ? "test" : "inquiry",
    isTest: isMarkedTest,
    inquiryId: undefined,
    salesEvents: undefined,
    status: undefined,
    clientIp: ip,
    userAgent: request.headers.get("user-agent") || "-",
    submittedAt: new Date().toISOString()
  };
  const errors = validate(payload);

  if (Object.keys(errors).length > 0) {
    return Response.json({ message: "Please complete the required fields.", errors }, { status: 400 });
  }

  payload.email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  payload.phone = typeof payload.phone === "string" ? payload.phone.trim() : "";
  payload.attachmentNote = typeof payload.attachmentNote === "string" ? payload.attachmentNote.trim() : "";
  payload.contactChannel = payload.email && payload.phone ? "Email / WhatsApp" : payload.phone ? "WhatsApp" : "Email";
  const sender = payload.email || payload.phone.replace(/\D/g, "");
  const rateLimitKey = ip + ":" + sender;
  if (!checkRateLimit(rateLimitKey)) {
    return Response.json(
      { message: "Too many submissions. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  if (payload.productSlug) {
    if (typeof payload.productSlug !== "string" || !/^[a-z0-9-]{1,180}$/.test(payload.productSlug)) return Response.json({message:"Invalid product."},{status:400});
    const product = await getProductBySlugWithCms(payload.productSlug);
    if (!product) return Response.json({message:"Unknown product."},{status:400});
    const locale = isLocale(payload.sourceLanguage) ? payload.sourceLanguage : "en";
    payload.productName = getLocalizedProductTitle(product, locale);
    payload.productModel = getProductInquiryModel(product);
    payload.productCategory = product.category;
    payload.productUrl = "/" + locale + "/products/" + product.slug;
  } else {
    payload.productModel = "";
    payload.productUrl = "";
  }

  // Scope the browser's retry key to this sender and keep record identifiers
  // under server control. The primary key makes retries safe across instances.
  const retryKey = typeof payload.submissionKey === "string" && /^[a-f0-9-]{36}$/i.test(payload.submissionKey)
    ? payload.submissionKey.toLowerCase()
    : "";
  const id = retryKey
    ? `inq-${createHash("sha256").update(JSON.stringify([sender, retryKey, isMarkedTest])).digest("hex").slice(0, 36)}`
    : undefined;

  let savedInquiry;
  try {
    savedInquiry = await saveInquirySubmission(payload, id);
  } catch (error) {
    console.error("Inquiry database write failed", error);
    return Response.json(
      { message: "We could not securely record your inquiry. Please try again in a moment." },
      { status: 503 }
    );
  }

  if (savedInquiry.duplicate) {
    return Response.json({
      inquiryId: savedInquiry.id,
      deliveryStatus: "recorded",
      duplicate: true
    }, { status: 202 });
  }

  if (!isMarkedTest && hasMarketingConsent(request.headers.get("cookie") || "")) {
    after(async () => {
      await recordMetaLead(payload).catch((error) => {
        console.warn("Meta CAPI Lead recording failed", { reason: error instanceof Error ? error.name : "unknown" });
      });
    });
  }

  // The inquiry itself is the system of record. Record attribution before an
  // optional email notification so a temporary mail-provider issue can never
  // make a valid customer lead look like a failed form submission.
  if (!isMarkedTest) await recordInquiryAttribution(payload);

  const emailPayload = { ...payload, inquiryId: savedInquiry.id };
  const delivery = await sendInquiryNotification(emailPayload, {
    text: inquiryText(emailPayload),
    html: inquiryHtml(emailPayload)
  }).catch(() => ({ sent: false, reason: "smtp-delivery-failed" }));
  const outcome = await recordInquiryNotificationResult(savedInquiry.id, {
    sent: delivery.sent,
    reason: delivery.reason,
    attempt: 1
  }).catch((error) => {
    console.error("Inquiry notification state update failed", { inquiryId: savedInquiry.id, reason: error?.name || "unknown" });
    return null;
  });

  if (delivery.sent) {
    return Response.json({
      message: "Thank you. Your inquiry has been sent successfully.",
      inquiryId: savedInquiry.id,
      deliveryStatus: "sent"
    });
  }

  return Response.json({
    message: "Your inquiry has been recorded. Email notification is pending; our team can still see your request.",
    inquiryId: savedInquiry.id,
    deliveryStatus: "recorded",
    notificationStatus: outcome?.status || "pending"
  }, { status: 202 });
}
