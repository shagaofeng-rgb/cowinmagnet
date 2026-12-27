"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Send } from "lucide-react";
import { getClientTrackingIdentity } from "@/lib/clientTrackingIdentity";
import { getLocaleFromPath, localizeHref } from "@/lib/i18n";
import { getPublicUi } from "@/lib/publicUi";

import { selectionCopy } from "@/lib/selectionCopy";
import { inquiryLabels, validPhone, validDrawingLink } from "@/lib/contactRules";
import { catalogLabels } from "@/lib/interiorLocale";

// A first-time visitor may still have the privacy choice open. Keep it usable
// and reveal the whole receipt without moving a response that is already visible.
function revealQuoteResponse(node: HTMLParagraphElement | null) {
  if (!node) return;
  requestAnimationFrame(() => {
    if (!node.isConnected) return;
    const box = node.getBoundingClientRect();
    const height = window.innerHeight;
    const covered = Array.from(document.querySelectorAll(
      ".marketing-preferences, .product-mobile-actions, .whatsapp-float, .site-header"
    )).some(element => {
      const r = element.getBoundingClientRect();
      return r.height > 0 && r.left < box.right && r.right > box.left &&
        r.top < box.bottom + 8 && r.bottom > box.top && getComputedStyle(element).visibility !== "hidden";
    });
    if (!covered && box.top >= 0 && box.bottom <= height - 8) return;
    // Never interrupt a visitor who navigated away while the request was pending.
    const submit = node.closest("form")?.querySelector('button[type="submit"]')?.getBoundingClientRect();
    if (!submit || submit.bottom < 0 || submit.top > height) return;
    const target = Math.max(86, Math.min(height * 0.25, height / 2 - box.height - 46));
    window.scrollBy({ top: box.top - target, behavior: "instant" });
  });
}

function submissionId() {
  if (typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (v, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + v.toString(16).padStart(2, "0")).join("");
}

function trackForm(type: string) {
  try {
    (window as Window & { __cowinTrackEvent?: (type: string) => void }).__cowinTrackEvent?.(type);
  } catch { /* Optional analytics must never affect a quote. */ }
}

export type ProductInquiryContext = {
  name: string;
  slug?: string;
  model?: string;
  family?: string;
  category?: string;
  selectionFields?: { name: string; label: string; placeholder: string }[];
  applicationFields?: { name: string; label: string; placeholder: string }[];
};

export type EngineeringInquiryPrefill = {
  industry?: string; goal?: string; depth?: string; feed?: string; capacity?: string;
  material: string;
  beltWidth: string;
  installationHeight: string;
  targetMetal: string;
  heightLabel: string;
  targetLabel: string;
};

type QuoteFormProps = {
  compact?: boolean;
  defaultProduct?: string;
  productContext?: ProductInquiryContext;
  prefill?: EngineeringInquiryPrefill;
  variant?: "default" | "home" | "project" | "contact";
};

export function QuoteForm({ compact = false, defaultProduct = "", productContext, prefill, variant = "default" }: QuoteFormProps) {
  const locale = getLocaleFromPath(usePathname());
  const ui = getPublicUi(locale);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "recorded" | "error">("idle");
  const inFlight = useRef(false);
  const previousAttempt = useRef<{ fields: string; key: string } | null>(null);
  const isHomeForm = variant === "home";
  const isProject = variant === "project";
  const isContact = variant === "contact";
  const isInterior = isProject || isContact;
  const [contactRule, drawingLabel, capacityLabel, stageLabel, phoneError, linkError] = inquiryLabels[locale];
  const drawing = <label className="field-wide">{drawingLabel}<input name="attachmentNote" type="url" dir="ltr" maxLength={1500} placeholder="https://…" /></label>;
  const labels = catalogLabels[locale];
  const applicationFields = productContext?.applicationFields;
  const applicationInputs = applicationFields?.map(({ name, label, placeholder }) => (
    <label key={name}>{label}<input name={name} placeholder={placeholder} defaultValue={prefill?.[name as keyof EngineeringInquiryPrefill]} maxLength={160} /></label>
  ));
  const selectedProduct = productContext ? (
    <span className="selected-product">
      {productContext.name}
      {productContext.model ? <small>{ui.productModel} <bdi>{productContext.model}</bdi></small> : null}
    </span>
  ) : null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    const form = event.currentTarget;
    setStatus("submitting");
    try {
      const payload: Record<string, unknown> = Object.fromEntries(new FormData(form));
      const email = String(payload.email || "").trim();
      const phone = String(payload.phone || "").trim();
      const link = String(payload.attachmentNote || "").trim();
      const invalid = !email && !phone ? ["email", contactRule] : phone && !validPhone(phone) ? ["phone", phoneError] : link && !validDrawingLink(link) ? ["attachmentNote", linkError] : null;
      if (invalid) {
        const input = form.elements.namedItem(invalid[0]) as HTMLInputElement;
        input.setCustomValidity(invalid[1]);
        input.reportValidity();
        setStatus("idle");
        return;
      }
      const fields = JSON.stringify(payload);
      if (previousAttempt.current?.fields !== fields) {
        previousAttempt.current = { fields, key: submissionId() };
      }
      payload.submissionKey = previousAttempt.current.key;
      payload.phone = payload.phone || payload.whatsapp || "";
      payload.productRequirement = payload.productRequirement || payload.requiredProduct || payload.productName || "";
      payload.materialType = payload.material || "";
      payload.applicationIndustry = payload.applicationIndustry || payload.industry || "";
      payload.installationPosition = payload.installationPosition || payload.installation || "";
      payload.selectionDetails = Object.entries(payload)
        .filter(([key, value]) => key.startsWith("selection") && value)
        .map(([key, value]) => `${key.replace(/^selection/, "")}: ${value}`)
        .join(" | ");
      payload.deviceType = window.matchMedia("(max-width: 767px)").matches ? "mobile" : "desktop";
      if (productContext?.slug) payload.productUrl = localizeHref("/products/" + productContext.slug, locale);
      payload.sourcePath = window.location.pathname;
      payload.pageUrl = window.location.origin + window.location.pathname;
      payload.sourceLanguage = document.documentElement.lang || window.location.pathname.split("/").filter(Boolean)[0] || "en";
      payload.utm = new URLSearchParams([...new URLSearchParams(window.location.search)].filter(([key]) => /^utm_(source|medium|campaign|term|content)$/.test(key))).toString();
      payload.attribution = (window as typeof window & { __cowinAttribution?: unknown }).__cowinAttribution || null;
      const trackingIdentity = getClientTrackingIdentity();
      payload.visitorId = trackingIdentity.visitorId;
      payload.sessionId = trackingIdentity.sessionId;
      const metaEventId = "lead-" + payload.submissionKey;
      payload.metaEventId = metaEventId;
      try {
        const ids = window.__cowinMetaBrowserIds?.();
        payload.metaFbp = ids?.fbp || "";
        payload.metaFbc = ids?.fbc || "";
      } catch { /* Tracking is optional. */ }

      trackForm("submit_form_attempt");
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => null);

      const tracker = (window as typeof window & { __cowinTrackEvent?: (type: string, extra?: Record<string, unknown>) => void }).__cowinTrackEvent;
      if (!response.ok || !result?.inquiryId) throw new Error("Submission not recorded");
      if (!result.duplicate) {
        try {
          tracker?.("submit_form_success", { page: window.location.pathname });
          window.__cowinMetaTrack?.("Lead", {
            content_name: productContext?.name || "Website inquiry",
            content_category: "B2B inquiry"
          }, { eventId: metaEventId, sendServer: false });
        } catch { /* A blocked pixel cannot invalidate a saved inquiry. */ }
      }
      form.reset();
      previousAttempt.current = null;
      setStatus(response.ok ? (result?.deliveryStatus === "sent" ? "success" : "recorded") : "error");
    } catch {
      trackForm("submit_form_error");
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <form method="post" onSubmit={submit} onInvalidCapture={event => {
      const field = (event.target as HTMLInputElement).name;
      trackForm("form_invalid_" + (["email","phone","consent","name","message","attachmentNote"].includes(field) ? field : "other"));
    }} onInput={event => {
      const input = event.target;
      if (input instanceof HTMLInputElement) input.setCustomValidity("");
      const email = event.currentTarget.elements.namedItem("email");
      if (email instanceof HTMLInputElement) email.setCustomValidity("");
    }} className={`quote-form ${compact ? "quote-form-compact" : ""} ${isHomeForm ? "quote-form-home" : ""} ${isInterior ? "inner-quote-form" : ""}`}>
      {productContext ? (
        <>
          <input type="hidden" name="productName" value={productContext.name} />
          {productContext.slug ? <input type="hidden" name="productSlug" value={productContext.slug} /> : null}
          <input type="hidden" name="productModel" value={productContext.model || ""} />
          <input type="hidden" name="productCategory" value={productContext.category || ""} />
          <input type="hidden" name="productFamily" value={productContext.family || ""} />
          <input type="hidden" name="requiredProduct" value={productContext.name} />
        </>
      ) : null}
      <div className="field-grid">
        <label className="form-honeypot" aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <p className="contact-rule">{contactRule}</p>
        {isHomeForm ? (
          <>
            <label className="field-wide">{ui.country}<input name="country" autoComplete="country-name" placeholder={ui.countryHint} /></label>
            <label className="field-wide">
              <span>{ui.name} <span aria-hidden="true">*</span></span>
              <input name="name" autoComplete="name" required placeholder={ui.yourName} />
            </label>
            <label className="field-wide">
              <span>{ui.company}</span>
              <input name="company" autoComplete="organization" placeholder={ui.yourCompany} />
            </label>
            <label>
              <span>{ui.email}</span>
              <input name="email" type="email" autoComplete="email" placeholder="name@company.com" />
            </label>
            <label>
              <span>{ui.phone}</span>
              <input name="phone" type="tel" autoComplete="tel" placeholder="+1 555 000 0000" />
            </label>
            <label className="field-wide">
              <span>{ui.selectProduct}</span>
              <select name="requiredProduct" defaultValue={defaultProduct}>
                <option value="" disabled>{ui.selectProductHint}</option>
                <option value="Suspended Magnets">{ui.suspendedMagnets}</option>
                <option value="Magnetic Pulleys">{ui.magneticPulleys}</option>
                <option value="Drum Magnetic Separators">{ui.drumSeparators}</option>
                <option value="Magnetic Bars & Grates">{ui.barsGrates}</option>
                <option value="Customized Solution">{ui.customizedSolution}</option>
              </select>
            </label>
            <label className="field-wide">
              <span>{ui.project} <span aria-hidden="true">*</span></span>
              <textarea name="message" required placeholder={ui.projectHint} rows={4} />
            </label>
          </>
        ) : isInterior ? (
          <>
            <fieldset><legend>{isProject ? <span className="inner-step-number" aria-hidden>1</span> : null}{labels.contact}</legend><div className="inner-field-grid">
              <label>{ui.name} *<input name="name" required autoComplete="name" placeholder={ui.yourName} /></label>
              <label>{ui.company}<input name="company" autoComplete="organization" placeholder={ui.yourCompany} /></label>
              <label>{ui.email}<input name="email" type="email" autoComplete="email" placeholder="name@company.com" /></label>
              <label>{ui.phone}<input name="phone" type="tel" autoComplete="tel" placeholder="+1 555 000 0000" /></label>
              {isProject ? <label>{ui.country}<input name="country" autoComplete="country-name" placeholder={ui.countryHint} /></label> : null}
            </div></fieldset>
            <fieldset><legend>{isProject ? <span className="inner-step-number" aria-hidden>2</span> : null}{isProject ? labels.application : labels.message}</legend><div className="inner-field-grid">
              {isProject ? <label>{ui.industry}<input name="industry" defaultValue={prefill?.industry} placeholder={ui.industry} /></label> : null}
              {isProject && !applicationFields ? <label>{ui.material}<input name="material" placeholder={ui.material} defaultValue={prefill?.material} /></label> : null}
              {selectedProduct ? <div className="field-wide selected-product-field">{ui.selectedProduct}{selectedProduct}</div> : (
                <label className="field-wide">{ui.productInterest}
                  <input name="requiredProduct" defaultValue={defaultProduct} placeholder={ui.productInterestHint} />
                </label>
              )}
              {!isProject ? <label className="field-wide">{ui.requirements} *<textarea name="message" required maxLength={3000} rows={4} placeholder={ui.requirementsHint} /></label> : null}
            </div></fieldset>
            {isProject ? <fieldset><legend><span className="inner-step-number" aria-hidden>3</span>{labels.operation}</legend><div className="inner-field-grid">
              {applicationInputs || <>
                <label>{ui.beltWidth}<input name="beltWidth" placeholder="800 mm" defaultValue={prefill?.beltWidth} /></label>
                <label>{ui.installation}<input name="installation" placeholder={ui.installation} /></label>
                {prefill ? <label>{prefill.heightLabel}<input name="installationHeight" defaultValue={prefill.installationHeight} maxLength={160} /></label> : null}
              </>}
              {prefill?.goal && <label>{selectionCopy[locale][0]}<input name="selectionGoal" defaultValue={prefill.goal}/></label>}
              {prefill?.depth && <label>{selectionCopy[locale][6]}<input name="selectionDepthMm" defaultValue={prefill.depth}/></label>}
              {prefill?.feed && <label>{selectionCopy[locale][8]}<input name="selectionFeed" defaultValue={prefill.feed}/></label>}
              {prefill ? <label>{prefill.targetLabel}<input name="selectionTargetMetal" defaultValue={prefill.targetMetal} maxLength={160} /></label> : null}
              <label className="field-wide">{ui.requirements} *<textarea name="message" required maxLength={3000} rows={4} placeholder={ui.requirementsHint} /></label>
              <label>{capacityLabel}<input name="capacity" defaultValue={prefill?.capacity ? prefill.capacity+" t/h" : ""} placeholder="t/h · m³/h" /></label>
              <label>{stageLabel}<input name="projectStage" maxLength={100} /></label>
            </div></fieldset> : null}
            <div className="inner-form-consent"><label><input type="checkbox" name="consent" value="true" required /> <span>{labels.consent} *</span></label><Link href={localizeHref("/privacy-policy", locale)} target="_blank" rel="noopener noreferrer">{ui.privacy}</Link></div>
          </>
        ) : (
          <>
            <label>
              {ui.name}
              <input name="name" required placeholder={ui.yourName} />
            </label>
            <label>
              {ui.email}
              <input name="email" type="email" placeholder="name@company.com" />
            </label>
            <label>
              {ui.country}
              <input name="country" placeholder={ui.countryHint} />
            </label>
            <label>
              {ui.phone}
              <input name="phone" type="tel" autoComplete="tel" placeholder="+1 555 000 0000" />
            </label>
            {!compact && !productContext && (
              <>
                <label>
                  {ui.industry}
                  <input name="industry" defaultValue={prefill?.industry} placeholder={ui.industry} />
                </label>
                <label>
                  {ui.material}
                  <input name="material" placeholder={ui.material} />
                </label>
                <label>
                  {ui.beltWidth}
                  <input name="beltWidth" placeholder="800 mm" />
                </label>
                <label>
                  {ui.installation}
                  <input name="installation" placeholder={ui.installation} />
                </label>
              </>
            )}
            {productContext ? (
              <div className="field-wide selected-product-field">
                {ui.selectedProduct}
                {selectedProduct}
              </div>
            ) : (
              <label className="field-wide">
                {ui.productInterest}
                <input name="requiredProduct" defaultValue={defaultProduct} placeholder={ui.productInterestHint} />
              </label>
            )}
            {applicationInputs || productContext?.selectionFields?.map((field) => (
              <label key={field.name}>
                {field.label}
                <input name={field.name} placeholder={field.placeholder} />
              </label>
            ))}
            <label className="field-wide">
              {ui.requirements}
              <textarea name="message" required placeholder={ui.requirementsHint} rows={compact ? 4 : 6} />
            </label>

          </>
        )}
        {drawing}
        {!isInterior && <label className="inquiry-terms"><input type="checkbox" required name="consent" value="true"/><span>{labels.consent} * <Link href={localizeHref("/privacy-policy", locale)} target="_blank" rel="noopener noreferrer">{ui.privacy}</Link></span></label>}
      </div>
      <button className="btn btn-primary" type="submit" disabled={status === "submitting"}>
        <Send size={17} aria-hidden />
        {status === "submitting" ? ui.sending : ui.submit}
      </button>
      {status === "success" && (
        <p ref={revealQuoteResponse} className="form-success" role="status" aria-live="polite">{ui.success}</p>
      )}
      {status === "recorded" && (
        <p ref={revealQuoteResponse} className="form-success" role="status" aria-live="polite">{ui.recorded}</p>
      )}
      {status === "error" && (
        <p ref={revealQuoteResponse} className="form-error" role="alert">{ui.error} <a href="mailto:info@cowinmagnet.com">info@cowinmagnet.com</a></p>
      )}
    </form>
  );
}
